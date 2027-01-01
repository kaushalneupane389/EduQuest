import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import {
  createSessionToken,
  hashPassword,
  serializeUser,
  setSessionCookie,
} from "@/lib/auth";
import { ApiError, apiHandler, readJson } from "@/lib/api";
import { signupSchema, validationError } from "@/lib/validation";
import { getClientKey, rateLimit } from "@/lib/rate-limit";
import { getAvatar } from "@/lib/games";

export const POST = apiHandler(async (request) => {
  const limit = rateLimit(`signup:${getClientKey(request)}`, {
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

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new ApiError(
      "An account with this email already exists. Try logging in instead.",
      409,
      { email: "This email is already registered." },
    );
  }

  const passwordHash = await hashPassword(password);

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
      throw new ApiError(
        "An account with this email already exists. Try logging in instead.",
        409,
        { email: "This email is already registered." },
      );
    }
    throw error;
  }

  const token = await createSessionToken(user);
  await setSessionCookie(token);

  return Response.json({ user: serializeUser(user) }, { status: 201 });
});
