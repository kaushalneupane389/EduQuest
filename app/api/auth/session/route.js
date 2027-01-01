import { getSessionUser } from "@/lib/auth";
import { apiHandler } from "@/lib/api";

/**
 * GET /api/auth/session — who is on this device right now?
 * Always 200: { user } for a signed-in guest or account, { user: null } for a
 * visitor. Used by the start page so a returning guest is recognised without
 * a noisy 401.
 */
export const GET = apiHandler(async () => {
  const user = await getSessionUser();
  return Response.json({ user: user || null });
});
