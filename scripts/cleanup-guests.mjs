/**
 * Delete guest accounts that have been inactive for 180 days, together with
 * everything they did (progress, attempts, unfinished runs).
 *
 *   node --env-file=.env.local scripts/cleanup-guests.mjs              # dry run: list only
 *   node --env-file=.env.local scripts/cleanup-guests.mjs --confirm    # actually delete
 *   node --env-file=.env.local scripts/cleanup-guests.mjs --days=30 --confirm
 *
 * npm run guests:cleanup            (dry run)
 * npm run guests:cleanup:run        (delete)
 *
 * Run it on a schedule (cron / a daily job). Nothing is deleted without --confirm.
 */
import mongoose from "mongoose";
import { cleanupInactiveGuests } from "../lib/guest-server.js";
import { GUEST_INACTIVITY_DAYS } from "../lib/guest.js";

const args = process.argv.slice(2);
const confirm = args.includes("--confirm");
const daysArg = args.find((arg) => arg.startsWith("--days="));
const days = daysArg ? Number(daysArg.split("=")[1]) : GUEST_INACTIVITY_DAYS;

if (!Number.isFinite(days) || days < 1) {
  console.error("--days must be a positive number, e.g. --days=180");
  process.exit(1);
}

async function run() {
  const summary = await cleanupInactiveGuests({ days, dryRun: !confirm });
  console.log(
    `Guests inactive since ${summary.cutoff.toISOString()} (${days} days): ${summary.found} found.`,
  );
  for (const guest of summary.guests) {
    const last = guest.lastActiveAt ? new Date(guest.lastActiveAt).toISOString().slice(0, 10) : "unknown";
    console.log(`  - ${guest.name}  [${guest.id}]  last active ${last}`);
  }

  if (summary.dryRun) {
    console.log("\nDry run: nothing was deleted. Re-run with --confirm to remove these guests.");
    return;
  }

  console.log(
    `\nDeleted ${summary.deleted} guest account(s) with ` +
      `${summary.removed.progress} progress record(s), ` +
      `${summary.removed.attempts} attempt(s) and ` +
      `${summary.removed.runs} unfinished run(s).`,
  );
}

run()
  .catch((error) => {
    console.error("Cleanup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
