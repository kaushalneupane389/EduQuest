import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, apiHandler, readJson, requireUser } from "@/lib/api";
import { passwordSchema, validationError } from "@/lib/validation";
import { getClientKey, rateLimit } from "@/lib/rate-limit";

export const POST = apiHandler(async (request) => {
  const current = await requireUser();
  if (current.isGuest) {
    throw new ApiError(
      "Guest players don't have a password yet. Save your progress first to create one.",
      400,
    );
  }

  const limit = await rateLimit(`password:${getClientKey(request)}:${current.id}`, {
    limit: 6,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    throw new ApiError(
      `Too many attempts. Please try again in ${limit.retryAfter} seconds.`,
      429,
    );
  }

  const body = await readJson(request);
  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  await connectDB();
  const user = await User.findById(current.id).select("+passwordHash");
  if (!user) throw new ApiError("Account not found.", 404);

  const matches = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError("Your current password is incorrect.", 400, {
      currentPassword: "That doesn't match your current password.",
    });
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    throw new ApiError("Choose a new password that is different from the old one.", 400, {
      newPassword: "New password must be different from the current one.",
    });
  }

  user.passwordHash = await hashPassword(parsed.data.newPassword);
  // Invalidate sessions issued with the old password, then keep this device signed in.
  user.sessionVersion = (Number(user.sessionVersion) || 0) + 1;
  await user.save();
  await setSessionCookie(await createSessionToken(user));

  return Response.json({ ok: true, message: "Password updated successfully." });
});
