import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import {
  createSessionToken,
  findUserForLogin,
  getSessionUser,
  serializeUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, apiHandler, readJson } from "@/lib/api";
import { loginSchema, validationError } from "@/lib/validation";
import { getClientKey, rateLimit } from "@/lib/rate-limit";
import { mergeGuestIntoAccount } from "@/lib/guest-server";

export const POST = apiHandler(async (request) => {
  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  const { email, password } = parsed.data;
  const limit = await rateLimit(`login:${getClientKey(request)}:${email}`, {
    limit: 10,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    throw new ApiError(
      `Too many login attempts. Please wait ${limit.retryAfter} seconds and try again.`,
      429,
    );
  }

  const user = await findUserForLogin(email);
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid) {
    // Wrong email or password: the guest on this device stays exactly as it was.
    throw new ApiError("Email or password is incorrect. Please try again.", 401);
  }

  // Logging in while playing as a guest carries the guest's progress over.
  const current = await getSessionUser();
  let merged = null;
  if (current?.isGuest && current.id !== String(user._id) && user.role === "student") {
    const result = await mergeGuestIntoAccount(current.id, user._id);
    if (result) {
      merged = {
        xp: result.xp,
        coins: result.coins,
        badges: result.badges,
        gamesMerged: result.gamesMerged,
        attempts: result.attempts,
      };
    }
  }

  await connectDB();
  await User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } });
  const fresh = merged ? await User.findById(user._id).lean() : user.toObject();

  const token = await createSessionToken(fresh);
  await setSessionCookie(token);

  return Response.json({ user: serializeUser(fresh), merged });
});
