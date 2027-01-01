import {
  createSessionToken,
  getSessionUser,
  serializeUser,
  setSessionCookie,
  GUEST_SESSION_MAX_AGE,
} from "@/lib/auth";
import { ApiError, apiHandler } from "@/lib/api";
import { getClientKey, rateLimit } from "@/lib/rate-limit";
import { createGuestUser } from "@/lib/guest-server";

/**
 * POST /api/auth/guest — "Play now": start (or resume) a guest session.
 * One tap, no typing: a friendly nickname, a random avatar, a 180-day cookie.
 */
export const POST = apiHandler(async (request) => {
  // Already playing on this device: never create a second guest.
  const current = await getSessionUser();
  if (current) {
    return Response.json({ user: current, resumed: true });
  }

  const limit = await rateLimit(`guest:${getClientKey(request)}`, {
    limit: 30,
    windowMs: 10 * 60_000,
  });
  if (!limit.ok) {
    throw new ApiError(
      `Lots of games started from this device! Please try again in ${limit.retryAfter} seconds.`,
      429,
    );
  }

  const user = await createGuestUser();
  const token = await createSessionToken(user, GUEST_SESSION_MAX_AGE);
  await setSessionCookie(token, GUEST_SESSION_MAX_AGE);

  return Response.json({ user: serializeUser(user), resumed: false }, { status: 201 });
});
