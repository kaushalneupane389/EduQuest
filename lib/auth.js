import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { connectDB } from "./mongodb";
import { User } from "./models";
import { getAvatar, getLevelInfo } from "./games";

export const SESSION_COOKIE = "eduquest_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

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

export async function createSessionToken(user) {
  return new SignJWT({
    role: user.role,
    name: user.name,
    sv: Number(user.sessionVersion) || 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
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

export async function setSessionCookie(token) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, cookieOptions());
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", cookieOptions(0));
}

export function serializeUser(user) {
  const xp = Number(user.xp) || 0;
  const avatar = getAvatar(user.avatar);
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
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
    return serializeUser(user);
  } catch {
    return null;
  }
}

export async function findUserForLogin(email) {
  await connectDB();
  return User.findOne({ email: String(email).toLowerCase() }).select(
    "+passwordHash",
  );
}
