import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { connectDB } from "./mongodb";
import { User } from "./models";
import { getAvatar, getLevelInfo } from "./games";
import { GUEST_RENEW_AFTER, GUEST_SESSION_MAX_AGE } from "./guest";

export const SESSION_COOKIE = "eduquest_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days for real accounts
export { GUEST_SESSION_MAX_AGE }; // 180 days for guests, renewed while in use

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET must be set to a random string of at least 32 characters.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function sessionMaxAgeFor(user) {
  return user?.isGuest ? GUEST_SESSION_MAX_AGE : SESSION_MAX_AGE;
}

export async function createSessionToken(user, maxAge = sessionMaxAgeFor(user)) {
  return new SignJWT({
    role: user.role,
    name: user.name,
    sv: Number(user.sessionVersion) || 0,
    guest: Boolean(user.isGuest),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getSecret());
}

function cookieOptions(maxAge = SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function setSessionCookie(token, maxAge = SESSION_MAX_AGE) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, cookieOptions(maxAge));
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", cookieOptions(0));
}

export function serializeUser(user) {
  const xp = Number(user.xp) || 0;
  const avatar = getAvatar(user.avatar);
  const isGuest = Boolean(user.isGuest);
  return {
    id: String(user._id),
    name: user.name,
    email: user.email || null,
    isGuest,
    role: user.role,
    grade: user.grade,
    avatar: user.avatar || "fox",
    avatarEmoji: avatar.emoji,
    xp,
    coins: Number(user.coins) || 0,
    totalScore: Number(user.totalScore) || 0,
    badges: (user.badges || []).map((badge) => ({
      id: badge.id,
      earnedAt: badge.earnedAt,
    })),
    level: getLevelInfo(xp),
    createdAt: user.createdAt,
    lastActiveAt: user.lastActiveAt,
  };
}

const GUEST_TOUCH_INTERVAL_MS = 60 * 60 * 1000; // write lastActiveAt at most hourly

export async function getSessionUser() {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload?.sub) return null;
    await connectDB();
    const user = await User.findById(payload.sub).lean();
    if (!user) return null;
    if ((Number(user.sessionVersion) || 0) !== (Number(payload.sv) || 0)) {
      return null;
    }

    if (user.isGuest) {
      const nowMs = Date.now();
      const remainingSec = (Number(payload.exp) || 0) - Math.floor(nowMs / 1000);
      // Sliding 180-day session: re-issue the cookie once fewer than 150 days remain.
      if (remainingSec < GUEST_SESSION_MAX_AGE - GUEST_RENEW_AFTER) {
        try {
          const renewed = await createSessionToken(user, GUEST_SESSION_MAX_AGE);
          await setSessionCookie(renewed, GUEST_SESSION_MAX_AGE);
        } catch {
          // Server Components cannot set cookies; the next API call will renew it.
        }
      }
      // Keeps "inactive for 180 days" honest without a write on every request.
      const lastActive = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
      if (nowMs - lastActive > GUEST_TOUCH_INTERVAL_MS) {
        await User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } });
      }
    }

    return serializeUser(user);
  } catch {
    return null;
  }
}

export async function findUserForLogin(email) {
  await connectDB();
  return User.findOne({
    email: String(email).toLowerCase(),
    isGuest: { $ne: true },
  }).select("+passwordHash");
}
