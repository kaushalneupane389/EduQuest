import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { apiHandler } from "@/lib/api";
import { deleteGuestAccount } from "@/lib/guest-server";

export const POST = apiHandler(async () => {
  const user = await getSessionUser();
  if (user) {
    if (user.isGuest) {
      // A guest has no way back in: logging out ends the guest and clears
      // their stars, coins, badges and attempts.
      await deleteGuestAccount(user.id);
    } else {
      await connectDB();
      await User.updateOne({ _id: user.id }, { $inc: { sessionVersion: 1 } });
    }
  }
  await clearSessionCookie();
  return Response.json({ ok: true });
});
