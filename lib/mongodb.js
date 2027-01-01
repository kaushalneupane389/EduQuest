import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || "eduquest";

if (!MONGODB_URI) {
  throw new Error(
    "MONGODB_URI is missing. Add it to .env.local before starting EduQuest.",
  );
}

const globalForMongoose = globalThis;

if (!globalForMongoose.__eduquestMongoose) {
  globalForMongoose.__eduquestMongoose = { conn: null, promise: null };
}

const cached = globalForMongoose.__eduquestMongoose;

export async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        dbName: MONGODB_DB,
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      })
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
