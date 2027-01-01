import { createHash } from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import { RateLimit } from "@/lib/models";

export function getClientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}

export async function rateLimit(key, { limit = 10, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const resetAt = new Date(windowStart + windowMs);
  const hashedKey = createHash("sha256").update(key).digest("hex");
  const bucketKey = `${hashedKey}:${windowStart}`;

  await connectDB();
  let bucket;
  try {
    bucket = await RateLimit.findOneAndUpdate(
      { key: bucketKey },
      { $inc: { count: 1 }, $setOnInsert: { resetAt } },
      { upsert: true, returnDocument: "after" },
    ).lean();
  } catch (error) {
    if (error?.code !== 11000) throw error;
    bucket = await RateLimit.findOneAndUpdate(
      { key: bucketKey },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    ).lean();
  }

  if (bucket.count > limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((resetAt.getTime() - now) / 1000)),
    };
  }
  return { ok: true, remaining: limit - bucket.count, retryAfter: 0 };
}
