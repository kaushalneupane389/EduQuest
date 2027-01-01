import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";

export async function GET() {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    return Response.json({
      ok: true,
      service: "eduquest",
      database: "connected",
      time: new Date().toISOString(),
    });
  } catch {
    return Response.json(
      { ok: false, service: "eduquest", database: "unavailable" },
      { status: 503 },
    );
  }
}
