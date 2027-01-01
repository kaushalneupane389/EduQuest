/**
 * Guest-mode index migration.
 *
 * Before guest mode, `email` was required and had a plain unique index, which
 * makes it impossible to store more than one guest (guests have no email).
 * This script replaces it with a partial unique index that only covers
 * documents whose email is a string, then makes sure every other User index
 * from lib/models.js exists.
 *
 * Safe to run more than once:
 *   node --env-file=.env.local scripts/migrate-guest-index.mjs
 *   npm run migrate:guest-index
 */
import mongoose from "mongoose";
import { User } from "../lib/models.js";

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || "eduquest";

if (!MONGODB_URI) {
  console.error("MONGODB_URI is missing. Run with: npm run migrate:guest-index (uses .env.local)");
  process.exit(1);
}

const PARTIAL = { email: { $type: "string" } };

function describe(index) {
  const bits = [index.name, JSON.stringify(index.key)];
  if (index.unique) bits.push("unique");
  if (index.partialFilterExpression) {
    bits.push(`partial ${JSON.stringify(index.partialFilterExpression)}`);
  }
  return bits.join("  ");
}

async function run() {
  await mongoose.connect(MONGODB_URI, {
    dbName: MONGODB_DB,
    serverSelectionTimeoutMS: 15000,
  });
  console.log(`Connected to database "${MONGODB_DB}".`);

  const users = mongoose.connection.db.collection("users");
  const before = await users.indexes();
  console.log(`\nIndexes before (${before.length}):`);
  for (const index of before) console.log("  -", describe(index));

  const isPartialTarget = (index) =>
    index.unique === true &&
    index.partialFilterExpression &&
    JSON.stringify(index.partialFilterExpression) === JSON.stringify(PARTIAL);

  let dropped = 0;
  for (const index of before) {
    if (index.name === "_id_") continue;
    const keys = Object.keys(index.key);
    const emailOnly = keys.length === 1 && keys[0] === "email" && index.key.email === 1;
    if (!emailOnly) continue;
    if (isPartialTarget(index)) {
      console.log(`\nPartial unique email index already in place: ${index.name}`);
      continue;
    }
    await users.dropIndex(index.name);
    dropped += 1;
    console.log(`\nDropped old email index: ${index.name} (unique=${Boolean(index.unique)})`);
  }

  const afterDrop = await users.indexes();
  const hasPartial = afterDrop.some(
    (index) => index.name === "email_1" && isPartialTarget(index),
  );
  if (!hasPartial) {
    // Same name Mongoose uses, so model autoIndex finds it and does nothing.
    await users.createIndex(
      { email: 1 },
      { name: "email_1", unique: true, partialFilterExpression: PARTIAL },
    );
    console.log("Created partial unique index email_1");
  }

  // Creates any other index declared on the User schema (isGuest, role, …).
  await User.createIndexes();

  const after = await users.indexes();
  console.log(`\nIndexes after (${after.length}):`);
  for (const index of after) console.log("  -", describe(index));
  console.log(
    `\nDone. Dropped ${dropped} old index(es); guests can now be stored without an email.`,
  );
}

run()
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
