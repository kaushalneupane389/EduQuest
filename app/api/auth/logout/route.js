import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { apiHandler } from "@/lib/api";

export const POST = apiHandler(async () => {
  const user = await getSessionUser();
  if (user) {
    await connectDB();
    await User.updateOne({ _id: user.id }, { $inc: { sessionVersion: 1 } });
  }
  await clearSessionCookie();
  return Response.json({ ok: true });
});
