import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import { serializeUser } from "@/lib/auth";
import { ApiError, apiHandler, readJson, requireUser } from "@/lib/api";
import { profileSchema, validationError } from "@/lib/validation";

export const GET = apiHandler(async () => {
  const user = await requireUser();
  return Response.json({ user });
});

export const PATCH = apiHandler(async (request) => {
  const current = await requireUser();
  const body = await readJson(request);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  await connectDB();
  const updated = await User.findByIdAndUpdate(
    current.id,
    {
      $set: {
        name: parsed.data.name,
        avatar: parsed.data.avatar,
        lastActiveAt: new Date(),
      },
    },
    { returnDocument: "after" },
  ).lean();

  if (!updated) throw new ApiError("Account not found.", 404);

  return Response.json({ user: serializeUser(updated) });
});
