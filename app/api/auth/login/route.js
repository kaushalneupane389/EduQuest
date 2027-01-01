import {
  createSessionToken,
  findUserForLogin,
  serializeUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, apiHandler, readJson } from "@/lib/api";
import { loginSchema, validationError } from "@/lib/validation";
import { getClientKey, rateLimit } from "@/lib/rate-limit";

export const POST = apiHandler(async (request) => {
  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  const { email, password } = parsed.data;
  const limit = rateLimit(`login:${getClientKey(request)}:${email}`, {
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
    throw new ApiError("Email or password is incorrect. Please try again.", 401);
  }

  user.lastActiveAt = new Date();
  await user.save();

  const token = await createSessionToken(user);
  await setSessionCookie(token);

  return Response.json({ user: serializeUser(user) });
});
