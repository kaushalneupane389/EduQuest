/* Temporary Phase 2 verification script — deleted before commit. */
import mongoose from "mongoose";
import { SignJWT } from "jose";
import { connectDB } from "./lib/mongodb.js";
import { User, Progress, Attempt, QuizRun, Question } from "./lib/models.js";
import { cleanupInactiveGuests, mergeGuestIntoAccount } from "./lib/guest-server.js";
import { AVATARS } from "./lib/games.js";

const BASE = "http://localhost:3000";
const TS = Date.now();
let pass = 0;
const failures = [];
function check(name, cond, extra = "") {
  if (cond) {
    pass += 1;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(`${name} ${extra}`);
    console.log(`  FAIL ${name} ${extra}`);
  }
}

function makeClient(ip = "10.9.9.1") {
  let cookie = "";
  const client = {
    get cookie() {
      return cookie;
    },
    setCookie(value) {
      cookie = value;
    },
    async req(method, path, body, headers = {}) {
      const res = await fetch(BASE + path, {
        method,
        redirect: "manual",
        headers: {
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
          "x-forwarded-for": ip,
          ...(cookie ? { cookie } : {}),
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
      let setCookie = "";
      for (const raw of setCookies) {
        const [pair] = raw.split(";");
        if (pair.startsWith("eduquest_session=")) {
          const value = pair.slice("eduquest_session=".length);
          cookie = value ? `eduquest_session=${value}` : "";
          setCookie = raw;
        }
      }
      let data = null;
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = text.slice(0, 200);
      }
      return { status: res.status, data, setCookie, headers: res.headers };
    },
    get(path) {
      return client.req("GET", path);
    },
    post(path, body) {
      return client.req("POST", path, body ?? {});
    },
    patch(path, body) {
      return client.req("PATCH", path, body);
    },
  };
  return client;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(BASE + "/api/health");
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await sleep(1000);
  }
  throw new Error("Dev server did not start");
}

async function playStage(client, slug, stage, correctCount) {
  const start = await client.post(`/api/games/${slug}/start`, { stage });
  if (start.status !== 201) throw new Error(`start failed ${start.status} ${JSON.stringify(start.data)}`);
  const { runId, questions } = start.data;
  for (let i = 0; i < questions.length; i += 1) {
    const q = await Question.findById(questions[i].id).lean();
    const selectedIndex = i < correctCount ? q.correctIndex : (q.correctIndex + 1) % 4;
    const ans = await client.post(`/api/games/${slug}/answer`, {
      runId,
      questionId: questions[i].id,
      selectedIndex,
    });
    if (ans.status !== 200) throw new Error(`answer failed ${ans.status} ${JSON.stringify(ans.data)}`);
  }
  const done = await client.post(`/api/games/${slug}/complete`, { runId, durationSec: 40 });
  if (done.status !== 200) throw new Error(`complete failed ${done.status} ${JSON.stringify(done.data)}`);
  return done.data;
}

const createdGuestIds = [];
const cleanupEmails = [`phase2+${TS}-a@example.com`, `phase2+${TS}-b@example.com`, `phase2+${TS}-c@example.com`];

async function main() {
  await waitForServer();
  await connectDB();
  console.log("Connected. Running Phase 2 checks…\n");

  // ── 1. Guest creation ──────────────────────────────────────────────────
  console.log("1. One-tap guest");
  const g1 = makeClient("10.9.9.11");
  const created = await g1.post("/api/auth/guest");
  check("POST /api/auth/guest → 201", created.status === 201, `got ${created.status}`);
  check("user is a guest", created.data.user?.isGuest === true);
  check("no email on guest", created.data.user?.email === null);
  check("friendly nickname", /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(created.data.user?.name || ""), created.data.user?.name);
  check("random avatar valid", AVATARS.some((a) => a.id === created.data.user?.avatar));
  check("cookie max-age is 180 days", /Max-Age=15552000/i.test(created.setCookie), created.setCookie);
  check("httpOnly cookie", /HttpOnly/i.test(created.setCookie));
  const g1Id = created.data.user.id;
  createdGuestIds.push(g1Id);

  const resumed = await g1.post("/api/auth/guest");
  check("second Play now resumes same guest", resumed.status === 200 && resumed.data.user.id === g1Id && resumed.data.resumed === true);

  const me1 = await g1.get("/api/me");
  check("GET /api/me after refresh returns same guest", me1.status === 200 && me1.data.user.id === g1Id);

  // ── 2. Guest plays everything ──────────────────────────────────────────
  console.log("2. Guest plays and earns");
  const first = await playStage(g1, "science-forest", 1, 4);
  check("first quest is perfect", first.passed === true && first.stars === 3 && first.perfect === true, JSON.stringify({ passed: first.passed, stars: first.stars }));
  check("guest result carries isGuest + isFirstQuest", first.user?.isGuest === true && first.isFirstQuest === true);
  check("XP/coins as before (10/5 per correct + 20 bonus)", first.xpEarned === 60 && first.coinsEarned === 20, `${first.xpEarned}/${first.coinsEarned}`);
  const second = await playStage(g1, "science-forest", 2, 4);
  check("second quest is not flagged first", second.isFirstQuest === false);
  const meAfter = await g1.get("/api/me");
  check("guest keeps XP/coins after refresh", meAfter.data.user.xp === 120 && meAfter.data.user.coins === 40 && meAfter.data.user.badges.length >= 3, JSON.stringify({ xp: meAfter.data.user.xp, coins: meAfter.data.user.coins, badges: meAfter.data.user.badges.length }));
  const progress = await g1.get("/api/progress");
  check("guest progress has 2 stages / 6 stars", progress.data.totals.totalGames === 2 && progress.data.games[0].stars === 6 && progress.data.games[0].unlockedStage === 3, JSON.stringify(progress.data.totals));

  // ── 3. Guest restrictions ──────────────────────────────────────────────
  console.log("3. Guest restrictions");
  const board = await g1.get("/api/leaderboard");
  check("leaderboard excludes guests", board.status === 200 && board.data.entries.every((e) => e.id !== g1Id) && board.data.isGuest === true && board.data.currentUserEntry === null);
  const boardClass = await g1.get("/api/leaderboard?scope=class");
  check("class board excludes guests", boardClass.data.entries.every((e) => e.id !== g1Id));
  for (const path of ["/api/teacher/overview", "/api/teacher/reports", "/api/teacher/questions"]) {
    const res = await g1.get(path);
    check(`guest blocked from ${path}`, res.status === 403, `got ${res.status}`);
  }
  const pw = await g1.post("/api/me/password", { currentPassword: "x", newPassword: "abcdefg1" });
  check("guest cannot change password", pw.status === 400, `got ${pw.status}`);
  const teacherPage = await g1.get("/teacher/questions");
  check("guest redirected away from /teacher/questions", [302, 303, 307, 308].includes(teacherPage.status) && (teacherPage.headers.get("location") || "").includes("/dashboard"), `${teacherPage.status} ${teacherPage.headers.get("location")}`);
  const startPage = await g1.get("/");
  check("guest can open start page (for login/merge)", startPage.status === 200, `got ${startPage.status}`);
  const dash = await g1.get("/dashboard");
  check("guest can open dashboard", dash.status === 200, `got ${dash.status}`);

  // ── 4. Sliding session renewal ─────────────────────────────────────────
  console.log("4. Sliding session");
  const secret = new TextEncoder().encode(process.env.SESSION_SECRET);
  const g1Doc = await User.findById(g1Id).lean();
  const soonExpiring = await new SignJWT({ role: "student", name: g1Doc.name, sv: 0, guest: true })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(g1Id)
    .setIssuedAt()
    .setExpirationTime(`${100 * 24 * 60 * 60}s`) // 100 days left → below 150 → renew
    .sign(secret);
  const renewal = makeClient("10.9.9.11");
  renewal.setCookie(`eduquest_session=${soonExpiring}`);
  const renewed = await renewal.get("/api/me");
  check("guest session renewed when < 150 days remain", renewed.status === 200 && /Max-Age=15552000/i.test(renewed.setCookie), renewed.setCookie?.slice(0, 80));
  const freshToken = await new SignJWT({ role: "student", name: g1Doc.name, sv: 0, guest: true })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(g1Id)
    .setIssuedAt()
    .setExpirationTime(`${175 * 24 * 60 * 60}s`)
    .sign(secret);
  const noRenewal = makeClient("10.9.9.11");
  noRenewal.setCookie(`eduquest_session=${freshToken}`);
  const kept = await noRenewal.get("/api/me");
  check("fresh guest session is not re-issued", kept.status === 200 && !kept.setCookie);

  // ── 5. Signup converts the same record ─────────────────────────────────
  console.log("5. Signup converts guest in place");
  const emailA = cleanupEmails[0];
  const badSignup = await g1.post("/api/auth/signup", { name: "A", email: "not-an-email", password: "short", grade: "Grade 5", avatar: "fox" });
  check("invalid signup → 400 and guest untouched", badSignup.status === 400 && (await g1.get("/api/me")).data.user?.isGuest === true);
  const upgraded = await g1.post("/api/auth/signup", { name: "Alex Phase", email: emailA, password: "Quest1234!", grade: "Grade 6", avatar: "panda" });
  check("signup → 201 upgraded", upgraded.status === 201 && upgraded.data.upgraded === true, `${upgraded.status} ${JSON.stringify(upgraded.data).slice(0, 120)}`);
  check("same record (same id)", upgraded.data.user.id === g1Id);
  check("account is no longer a guest", upgraded.data.user.isGuest === false && upgraded.data.user.email === emailA);
  check("XP/coins/stars carried over", upgraded.data.user.xp === 120 && upgraded.data.user.coins === 40 && upgraded.data.user.badges.length >= 3, JSON.stringify({ xp: upgraded.data.user.xp, coins: upgraded.data.user.coins }));
  check("account cookie is 7 days", /Max-Age=604800/i.test(upgraded.setCookie), upgraded.setCookie);
  const progressAfter = await g1.get("/api/progress");
  check("progress still there after upgrade", progressAfter.data.totals.totalGames === 2 && progressAfter.data.games[0].stars === 6);
  const oldGuestToken = soonExpiring; // token issued before the upgrade (sv 0)
  const stale = makeClient("10.9.9.11");
  stale.setCookie(`eduquest_session=${oldGuestToken}`);
  check("pre-upgrade guest token is revoked", (await stale.get("/api/me")).status === 401);
  const countByEmail = await User.countDocuments({ email: emailA });
  check("exactly one account with that email", countByEmail === 1);
  const loginA = makeClient("10.9.9.12");
  const loggedA = await loginA.post("/api/auth/login", { email: emailA, password: "Quest1234!" });
  check("can log in with new credentials", loggedA.status === 200 && loggedA.data.user.id === g1Id && loggedA.data.user.xp === 120);

  // ── 6. Failed signup leaves guest untouched ────────────────────────────
  console.log("6. Failed signup keeps guest");
  const g2 = makeClient("10.9.9.21");
  const g2c = await g2.post("/api/auth/guest");
  createdGuestIds.push(g2c.data.user.id);
  const g2First = await playStage(g2, "math-kingdom", 1, 3);
  const taken = await g2.post("/api/auth/signup", { name: "Taken", email: emailA, password: "Quest1234!", grade: "Grade 5", avatar: "fox" });
  check("signup with taken email → 409", taken.status === 409, `got ${taken.status}`);
  const g2me = await g2.get("/api/me");
  check("guest G2 untouched after failed signup", g2me.data.user.id === g2c.data.user.id && g2me.data.user.isGuest === true && g2me.data.user.xp === g2First.xpEarned, JSON.stringify({ xp: g2me.data.user?.xp, expected: g2First.xpEarned }));
  const g2doc = await User.findById(g2c.data.user.id).lean();
  check("guest G2 record still exists in DB", Boolean(g2doc && g2doc.isGuest === true && !g2doc.email));

  // ── 7. Login merges guest into an existing account ─────────────────────
  console.log("7. Login merges guest into account");
  const accountB = makeClient("10.9.9.31");
  const emailB = cleanupEmails[1];
  const signupB = await accountB.post("/api/auth/signup", { name: "Bella Phase", email: emailB, password: "Quest1234!", grade: "Grade 5", avatar: "lion" });
  check("account B created", signupB.status === 201);
  const bId = signupB.data.user.id;
  // Account B: science stage 1 + 2 perfect → 120 xp, 40 coins, 6 stars
  await playStage(accountB, "science-forest", 1, 4);
  await playStage(accountB, "science-forest", 2, 4);
  const bBefore = (await accountB.get("/api/me")).data.user;

  const g3 = makeClient("10.9.9.32");
  const g3c = await g3.post("/api/auth/guest");
  const g3Id = g3c.data.user.id;
  createdGuestIds.push(g3Id);
  // Guest G3: science stage 1 perfect (3 stars, 60 xp incl. bonus) + math stage 1 perfect (60 xp)
  await playStage(g3, "science-forest", 1, 4);
  await playStage(g3, "math-kingdom", 1, 4);
  const g3Before = (await g3.get("/api/me")).data.user;
  check("guest G3 has 120 xp / 40 coins / math unlocked", g3Before.xp === 120 && g3Before.coins === 40, JSON.stringify({ xp: g3Before.xp, coins: g3Before.coins }));

  const wrongLogin = await g3.post("/api/auth/login", { email: emailB, password: "WrongPass1" });
  check("wrong password → 401", wrongLogin.status === 401);
  const g3Still = await g3.get("/api/me");
  check("failed login leaves guest untouched", g3Still.data.user?.id === g3Id && g3Still.data.user?.isGuest === true && g3Still.data.user?.xp === 120);

  const mergedLogin = await g3.post("/api/auth/login", { email: emailB, password: "Quest1234!" });
  check("login → 200 with merge summary", mergedLogin.status === 200 && mergedLogin.data.merged && mergedLogin.data.user.id === bId, JSON.stringify(mergedLogin.data.merged));
  const mergedUser = mergedLogin.data.user;
  check("XP is the higher value, not the sum (120, not 240)", mergedUser.xp === Math.max(bBefore.xp, g3Before.xp) && mergedUser.xp === 120, `got ${mergedUser.xp}`);
  check("coins are the higher value, not the sum (40)", mergedUser.coins === Math.max(bBefore.coins, g3Before.coins) && mergedUser.coins === 40, `got ${mergedUser.coins}`);
  const mergedBadgeIds = mergedUser.badges.map((b) => b.id);
  check(
    "badges combined without duplicates (3 account + 4 guest, 3 shared → 4)",
    mergedUser.badges.length === 4 &&
      ["first-quest", "perfect-score", "science-star", "math-wizard"].every((id) => mergedBadgeIds.includes(id)) &&
      new Set(mergedBadgeIds).size === mergedBadgeIds.length,
    `got ${mergedBadgeIds.length}: ${mergedBadgeIds.join(",")}`,
  );
  const g3Gone = await User.findById(g3Id).lean();
  check("guest record removed", g3Gone === null);
  check("guest data removed (progress/attempts/runs)", (await Progress.countDocuments({ userId: g3Id })) === 0 && (await Attempt.countDocuments({ userId: g3Id })) === 0 && (await QuizRun.countDocuments({ userId: g3Id })) === 0);

  const bProgress = await accountB.get("/api/progress");
  const science = bProgress.data.games.find((g) => g.slug === "science-forest");
  const math = bProgress.data.games.find((g) => g.slug === "math-kingdom");
  check("science keeps 6 stars, 3 attempts (2 + 1 guest)", science.stars === 6 && science.stages[0].attempts === 2 && science.unlockedStage === 3, JSON.stringify({ stars: science.stars, a1: science.stages[0].attempts, u: science.unlockedStage }));
  check("math progress moved over (3 stars, unlocked 2)", math.stars === 3 && math.unlockedStage === 2, JSON.stringify({ stars: math.stars, u: math.unlockedStage }));
  check("attempts moved (2 account + 2 guest = 4)", bProgress.data.totals.totalGames === 4, `got ${bProgress.data.totals.totalGames}`);

  // Idempotency: merging the same guest again changes nothing
  const again = await mergeGuestIntoAccount(g3Id, bId);
  const bAfterAgain = (await accountB.get("/api/me")).data.user;
  const bProgressAgain = await accountB.get("/api/progress");
  check("merge is idempotent (second call is a no-op)", again === null && bAfterAgain.xp === mergedUser.xp && bAfterAgain.coins === mergedUser.coins && bAfterAgain.badges.length === mergedUser.badges.length && bProgressAgain.data.totals.totalGames === 4);
  const relogin = await makeClient("10.9.9.33").post("/api/auth/login", { email: emailB, password: "Quest1234!" });
  check("re-login returns same totals (no double count)", relogin.data.user.xp === 120 && relogin.data.user.coins === 40 && relogin.data.merged === null);

  // ── 8. Signup with a higher-XP guest keeps the guest's higher XP ────────
  console.log("8. Merge keeps the better stars per stage");
  const accountC = makeClient("10.9.9.41");
  const emailC = cleanupEmails[2];
  const signupC = await accountC.post("/api/auth/signup", { name: "Cara Phase", email: emailC, password: "Quest1234!", grade: "Grade 5", avatar: "owl" });
  const cId = signupC.data.user.id;
  await playStage(accountC, "math-kingdom", 1, 2); // 1 star, 20 xp, 10 coins
  const g4 = makeClient("10.9.9.42");
  const g4c = await g4.post("/api/auth/guest");
  const g4Id = g4c.data.user.id;
  createdGuestIds.push(g4Id);
  await playStage(g4, "math-kingdom", 1, 4); // 3 stars, 60 xp, 20 coins
  const g4Before = (await g4.get("/api/me")).data.user;
  const cBefore = (await accountC.get("/api/me")).data.user;
  const mergedC = await g4.post("/api/auth/login", { email: emailC, password: "Quest1234!" });
  check("higher guest XP wins (60 > 20)", mergedC.data.user.xp === 60 && cBefore.xp === 20 && g4Before.xp === 60, JSON.stringify({ merged: mergedC.data.user.xp, c: cBefore.xp, g: g4Before.xp }));
  check("higher guest coins win (20 > 10)", mergedC.data.user.coins === 20, `got ${mergedC.data.user.coins}`);
  const cProgress = await accountC.get("/api/progress");
  const cMath = cProgress.data.games.find((g) => g.slug === "math-kingdom");
  check("best stars kept per stage (3, not 1)", cMath.stages[0].stars === 3 && cMath.stages[0].bestScore === 40 && cMath.stages[0].attempts === 2, JSON.stringify(cMath.stages[0]));

  // ── 9. Teacher reports exclude guests ──────────────────────────────────
  console.log("9. Teacher reports exclude guests");
  const g5 = makeClient("10.9.9.51");
  const g5c = await g5.post("/api/auth/guest");
  const g5Id = g5c.data.user.id;
  createdGuestIds.push(g5Id);
  await playStage(g5, "science-forest", 1, 4);
  const teacher = makeClient("10.9.9.52");
  const tLogin = await teacher.post("/api/auth/login", { email: "teacher@eduquest.app", password: "Teach1234!" });
  check("demo teacher can log in", tLogin.status === 200 && tLogin.data.user.role === "teacher", `got ${tLogin.status}`);
  if (tLogin.status === 200) {
    const overview = await teacher.get("/api/teacher/overview");
    const reports = await teacher.get("/api/teacher/reports");
    check("teacher reports list no guests", reports.data.students.every((s) => s.id !== g5Id && s.id !== g3Id) && reports.data.students.some((s) => s.id === bId));
    const expectedStudents = await User.countDocuments({ role: "student", isGuest: { $ne: true } });
    check("teacher overview student count excludes guests", overview.data.stats.totalStudents === expectedStudents, `${overview.data.stats.totalStudents} vs ${expectedStudents}`);
    const guestAttempts = await Attempt.countDocuments({ userId: g5Id });
    check("guest's attempts are not in the class total", guestAttempts === 1 && overview.data.stats.totalAttempts === (await Attempt.countDocuments({ userId: { $in: await User.find({ role: "student", isGuest: { $ne: true } }).distinct("_id") } })));
  }
  const guestBoard = await g5.get("/api/leaderboard");
  check("leaderboard still hides guests after teacher check", guestBoard.data.entries.every((e) => e.id !== g5Id && e.id !== g4Id));

  // ── 10. Guest logout deletes the guest and its data ────────────────────
  console.log("10. Guest logout");
  const logout = await g5.post("/api/auth/logout");
  check("guest logout → 200 and cookie cleared", logout.status === 200 && /Max-Age=0/i.test(logout.setCookie), logout.setCookie);
  check("guest removed from DB", (await User.findById(g5Id).lean()) === null);
  check("guest progress/attempts/runs removed", (await Progress.countDocuments({ userId: g5Id })) === 0 && (await Attempt.countDocuments({ userId: g5Id })) === 0 && (await QuizRun.countDocuments({ userId: g5Id })) === 0);
  check("old guest cookie no longer works", (await g5.get("/api/me")).status === 401);

  // ── 11. Rate limit on guest creation ───────────────────────────────────
  console.log("11. Guest creation rate limit");
  const ip = `10.${(TS >> 8) % 250}.${TS % 250}.200`;
  let createdCount = 0;
  let limitedAt = 0;
  for (let i = 0; i < 33; i += 1) {
    const c = makeClient(ip);
    const res = await c.post("/api/auth/guest");
    if (res.status === 201) {
      createdCount += 1;
      createdGuestIds.push(res.data.user.id);
    } else if (res.status === 429) {
      limitedAt = i + 1;
      check("rate limit message is friendly", /try again in \d+ seconds/i.test(res.data.error || ""), res.data.error);
      break;
    }
  }
  check("30 guests per 10 min per IP, then 429", createdCount === 30 && limitedAt === 31, `created ${createdCount}, limited at ${limitedAt}`);

  // ── 12. Inactive guest cleanup ─────────────────────────────────────────
  console.log("12. Cleanup of inactive guests");
  const g6 = makeClient("10.9.9.61");
  const g6c = await g6.post("/api/auth/guest");
  const g6Id = g6c.data.user.id;
  createdGuestIds.push(g6Id);
  await playStage(g6, "science-forest", 1, 3);
  const old = new Date(Date.now() - 200 * 24 * 60 * 60 * 1000);
  await User.updateOne({ _id: g6Id }, { $set: { lastActiveAt: old, createdAt: old } });
  const g7 = makeClient("10.9.9.62");
  const g7c = await g7.post("/api/auth/guest");
  const g7Id = g7c.data.user.id;
  createdGuestIds.push(g7Id);
  await User.updateOne({ _id: g7Id }, { $set: { lastActiveAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) } });

  const dry = await cleanupInactiveGuests({ days: 180, dryRun: true });
  check("dry run finds the 200-day-old guest only", dry.guests.some((g) => g.id === g6Id) && !dry.guests.some((g) => g.id === g7Id), JSON.stringify(dry.guests.map((g) => g.name)));
  check("dry run deletes nothing", (await User.findById(g6Id).lean()) !== null && dry.deleted === 0);
  const real = await cleanupInactiveGuests({ days: 180, dryRun: false });
  check("confirm deletes the inactive guest + data", real.deleted >= 1 && (await User.findById(g6Id).lean()) === null && (await Progress.countDocuments({ userId: g6Id })) === 0 && (await Attempt.countDocuments({ userId: g6Id })) === 0);
  check("recent guest (10 days) is kept", (await User.findById(g7Id).lean()) !== null);

  // ── Cleanup test data ──────────────────────────────────────────────────
  console.log("\nCleaning up test data…");
  const guestIds = (await User.find({ isGuest: true, _id: { $in: createdGuestIds } }).distinct("_id"));
  await Promise.all([
    Progress.deleteMany({ userId: { $in: [...guestIds, ...(await User.find({ email: { $in: cleanupEmails } }).distinct("_id"))] } }),
    Attempt.deleteMany({ userId: { $in: [...guestIds, ...(await User.find({ email: { $in: cleanupEmails } }).distinct("_id"))] } }),
    QuizRun.deleteMany({ userId: { $in: [...guestIds, ...(await User.find({ email: { $in: cleanupEmails } }).distinct("_id"))] } }),
  ]);
  await User.deleteMany({ _id: { $in: guestIds } });
  await User.deleteMany({ email: { $in: cleanupEmails } });
  // Any other guests created by the rate-limit test
  await User.deleteMany({ isGuest: true, createdAt: { $gte: new Date(TS) } });

  console.log(`\n${pass} checks passed, ${failures.length} failed.`);
  if (failures.length) {
    for (const f of failures) console.log("  FAILED:", f);
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error("Test run crashed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
