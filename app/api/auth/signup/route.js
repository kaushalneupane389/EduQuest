import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import {
  createSessionToken,
  getSessionUser,
  hashPassword,
  serializeUser,
  setSessionCookie,
} from "@/lib/auth";
import { ApiError, apiHandler, readJson } from "@/lib/api";
import { signupSchema, validationError } from "@/lib/validation";
import { getClientKey, rateLimit } from "@/lib/rate-limit";
import { getAvatar } from "@/lib/games";
import { upgradeGuestToAccount } from "@/lib/guest-server";

const EMAIL_TAKEN = "An account with this email already exists. Try logging in instead.";

export const POST = apiHandler(async (request) => {
  const limit = await rateLimit(`signup:${getClientKey(request)}`, {
    limit: 8,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    throw new ApiError(
      `Too many attempts. Please try again in ${limit.retryAfter} seconds.`,
      429,
    );
  }

  const body = await readJson(request);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  const { name, email, password, grade, avatar } = parsed.data;
  await connectDB();

  const existing = await User.findOne({ email, isGuest: { $ne: true } }).lean();
  if (existing) {
    throw new ApiError(EMAIL_TAKEN, 409, {
      email: "This email is already registered.",
    });
  }

  const passwordHash = await hashPassword(password);
  const current = await getSessionUser();

  // A guest saving their progress: convert the very same record, so every
  // star, coin, badge, attempt and unlocked stage stays with the child.
  // If anything above failed, the guest record and cookie are untouched.
  if (current?.isGuest) {
    let upgraded = null;
    try {
      upgraded = await upgradeGuestToAccount(current.id, {
        name,
        email,
        passwordHash,
        grade,
        avatar: getAvatar(avatar).id,
      });
    } catch (error) {
      if (error?.code === 11000) {
        throw new ApiError(EMAIL_TAKEN, 409, {
          email: "This email is already registered.",
        });
      }
      throw error;
    }

    if (upgraded) {
      const token = await createSessionToken(upgraded);
      await setSessionCookie(token);
      return Response.json(
        { user: serializeUser(upgraded), upgraded: true },
        { status: 201 },
      );
    }
    // The guest record disappeared in the meantime (logged out elsewhere):
    // fall through and create a normal account instead.
  }

  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash,
      role: "student",
      grade,
      avatar: getAvatar(avatar).id,
      xp: 0,
      coins: 0,
      totalScore: 0,
      badges: [],
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(EMAIL_TAKEN, 409, {
        email: "This email is already registered.",
      });
    }
    throw error;
  }

  const token = await createSessionToken(user);
  await setSessionCookie(token);

  return Response.json({ user: serializeUser(user) }, { status: 201 });
});
