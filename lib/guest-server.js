import { connectDB } from "./mongodb.js";
import { Attempt, Progress, QuizRun, User } from "./models.js";
import {
  GUEST_INACTIVITY_DAYS,
  guestInactiveCutoff,
  mergeBadgeLists,
  mergeProgressDocs,
  randomGuestIdentity,
} from "./guest.js";

/**
 * Guest account operations. Every function is safe to retry:
 * merging uses max/union rules and removes what it has already merged,
 * deleting simply matches nothing the second time.
 */

export async function createGuestUser() {
  await connectDB();
  const { name, avatar } = randomGuestIdentity();
  const user = await User.create({
    name,
    avatar,
    isGuest: true,
    role: "student",
    grade: "Grade 5",
    xp: 0,
    coins: 0,
    totalScore: 0,
    badges: [],
  });
  return user.toObject();
}

/**
 * Turn a guest into a real account in place: same _id, so every star, coin,
 * badge, attempt and progress record stays attached.
 * Throws a duplicate-key error (code 11000) when the email is already taken.
 */
export async function upgradeGuestToAccount(
  guestId,
  { name, email, passwordHash, grade, avatar },
) {
  await connectDB();
  return User.findOneAndUpdate(
    { _id: guestId, isGuest: true },
    {
      $set: {
        name,
        email,
        passwordHash,
        grade,
        avatar,
        isGuest: false,
        upgradedAt: new Date(),
        lastActiveAt: new Date(),
      },
      // Old guest cookies stop working; the caller issues a fresh account cookie.
      $inc: { sessionVersion: 1 },
    },
    { returnDocument: "after" },
  ).lean();
}

export async function deleteGuestData(guestId) {
  await connectDB();
  const [progress, attempts, runs] = await Promise.all([
    Progress.deleteMany({ userId: guestId }),
    Attempt.deleteMany({ userId: guestId }),
    QuizRun.deleteMany({ userId: guestId }),
  ]);
  return {
    progress: progress.deletedCount || 0,
    attempts: attempts.deletedCount || 0,
    runs: runs.deletedCount || 0,
  };
}

/** Remove a guest and everything they did. Returns 1 when a guest was removed. */
export async function deleteGuestAccount(guestId) {
  await connectDB();
  await deleteGuestData(guestId);
  const result = await User.deleteOne({ _id: guestId, isGuest: true });
  return result.deletedCount || 0;
}

/**
 * Merge a guest into an existing student account, then remove the guest.
 *
 * Rules:
 *  - progress: best stars / score / accuracy per stage, attempts added,
 *    unlocked stage = the higher of the two
 *  - XP, coins, total score: the higher value (never added together)
 *  - badges: combined, earliest earned date kept
 *  - attempts: moved to the account; unfinished guest runs are discarded
 *  - the guest document is deleted last, so a retry finishes the job
 *
 * Returns null when there is nothing to merge (guest already gone, or the
 * target is not a student account).
 */
export async function mergeGuestIntoAccount(guestId, targetId) {
  await connectDB();
  if (String(guestId) === String(targetId)) return null;

  const [guest, target] = await Promise.all([
    User.findOne({ _id: guestId, isGuest: true }).lean(),
    User.findById(targetId).lean(),
  ]);
  if (!guest || !target || target.isGuest || target.role !== "student") {
    return null;
  }

  // 1. Per-game progress: merge into the account's doc, then drop the guest's.
  const [targetDocs, guestDocs] = await Promise.all([
    Progress.find({ userId: targetId }).lean(),
    Progress.find({ userId: guestId }).lean(),
  ]);
  const targetBySlug = new Map(targetDocs.map((doc) => [doc.gameSlug, doc]));
  let gamesMerged = 0;

  for (const guestDoc of guestDocs) {
    const targetDoc = targetBySlug.get(guestDoc.gameSlug);
    if (!targetDoc) {
      // The account has never played this game: move the document as it is.
      const moved = await Progress.findOneAndUpdate(
        { _id: guestDoc._id, userId: guestId },
        { $set: { userId: targetId } },
        { returnDocument: "after" },
      ).lean();
      if (moved) gamesMerged += 1;
      continue;
    }
    const merged = mergeProgressDocs(targetDoc, guestDoc, guestDoc.gameSlug);
    const updated = await Progress.findOneAndUpdate(
      { _id: targetDoc._id, userId: targetId },
      { $set: merged },
      { returnDocument: "after" },
    ).lean();
    if (updated) {
      await Progress.deleteOne({ _id: guestDoc._id, userId: guestId });
      gamesMerged += 1;
    }
  }

  // 2. Attempts move across; unfinished guest runs are thrown away.
  const movedAttempts = await Attempt.updateMany(
    { userId: guestId },
    { $set: { userId: targetId } },
  );
  await QuizRun.deleteMany({ userId: guestId });

  // 3. Account totals: higher value wins (never added), badges combined.
  const badges = mergeBadgeLists(target.badges, guest.badges);
  const xp = Math.max(Number(target.xp) || 0, Number(guest.xp) || 0);
  const coins = Math.max(Number(target.coins) || 0, Number(guest.coins) || 0);
  const totalScore = Math.max(
    Number(target.totalScore) || 0,
    Number(guest.totalScore) || 0,
  );
  const mergedUser = await User.findByIdAndUpdate(
    targetId,
    {
      $set: {
        xp,
        coins,
        totalScore,
        badges,
        lastActiveAt: new Date(),
      },
    },
    { returnDocument: "after" },
  ).lean();

  // 4. Remove the guest last. A retry after this point finds nothing to do.
  const removed = await User.deleteOne({ _id: guestId, isGuest: true });

  return {
    xp,
    coins,
    totalScore,
    badges: badges.length,
    gamesMerged,
    attempts: movedAttempts.modifiedCount || 0,
    removed: Boolean(removed.deletedCount),
    user: mergedUser,
  };
}

/**
 * List (and optionally delete) guests that have been inactive for `days`.
 * dryRun is the default so an accidental run never deletes anything.
 */
export async function cleanupInactiveGuests({
  days = GUEST_INACTIVITY_DAYS,
  dryRun = true,
  now = new Date(),
} = {}) {
  await connectDB();
  const cutoff = guestInactiveCutoff(days, now);
  const guests = await User.find({
    isGuest: true,
    $or: [
      { lastActiveAt: { $lt: cutoff } },
      { lastActiveAt: { $exists: false }, createdAt: { $lt: cutoff } },
    ],
  })
    .select("_id name avatar lastActiveAt createdAt")
    .sort({ lastActiveAt: 1 })
    .lean();

  const summary = {
    days,
    cutoff,
    dryRun,
    found: guests.length,
    deleted: 0,
    removed: { progress: 0, attempts: 0, runs: 0 },
    guests: guests.map((guest) => ({
      id: String(guest._id),
      name: guest.name,
      lastActiveAt: guest.lastActiveAt || guest.createdAt || null,
    })),
  };

  if (dryRun || !guests.length) return summary;

  const ids = guests.map((guest) => guest._id);
  const [progress, attempts, runs] = await Promise.all([
    Progress.deleteMany({ userId: { $in: ids } }),
    Attempt.deleteMany({ userId: { $in: ids } }),
    QuizRun.deleteMany({ userId: { $in: ids } }),
  ]);
  const users = await User.deleteMany({ _id: { $in: ids }, isGuest: true });

  summary.deleted = users.deletedCount || 0;
  summary.removed = {
    progress: progress.deletedCount || 0,
    attempts: attempts.deletedCount || 0,
    runs: runs.deletedCount || 0,
  };
  return summary;
}
