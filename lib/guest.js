import { AVATARS, getGame } from "./games.js";

/**
 * Guest mode rules — shared by the server code, the API routes and the scripts.
 * Pure helpers only (no database, no Next.js imports) so scripts can import them.
 */

export const GUEST_SESSION_DAYS = 180;
export const GUEST_SESSION_MAX_AGE = 60 * 60 * 24 * GUEST_SESSION_DAYS; // 180 days
// Sliding session: a guest cookie is re-issued once it has less than 150 days left.
export const GUEST_RENEW_AFTER = 60 * 60 * 24 * 30;
export const GUEST_INACTIVITY_DAYS = 180;

const NICKNAME_ADJECTIVES = [
  "Happy",
  "Brave",
  "Sunny",
  "Curious",
  "Clever",
  "Kind",
  "Jolly",
  "Bright",
  "Cheerful",
  "Gentle",
  "Bold",
  "Bouncy",
  "Merry",
  "Cozy",
  "Lucky",
  "Sparkly",
  "Mighty",
  "Nimble",
  "Peppy",
  "Snappy",
  "Zippy",
  "Dreamy",
  "Fuzzy",
  "Glowing",
];

/** A friendly throwaway name and matching avatar, e.g. "Happy Fox" with the fox. */
export function randomGuestIdentity(random = Math.random) {
  const avatar = AVATARS[Math.floor(random() * AVATARS.length)] || AVATARS[0];
  const adjective =
    NICKNAME_ADJECTIVES[Math.floor(random() * NICKNAME_ADJECTIVES.length)] ||
    NICKNAME_ADJECTIVES[0];
  return { name: `${adjective} ${avatar.label}`, avatar: avatar.id };
}

/** Combine badge lists without duplicates; the earliest earnedAt wins. */
export function mergeBadgeLists(targetBadges = [], guestBadges = []) {
  const byId = new Map();
  for (const badge of [...targetBadges, ...guestBadges]) {
    if (!badge?.id) continue;
    const earnedAt = badge.earnedAt ? new Date(badge.earnedAt) : new Date();
    const existing = byId.get(badge.id);
    if (!existing || earnedAt < existing.earnedAt) {
      byId.set(badge.id, { id: badge.id, earnedAt });
    }
  }
  return [...byId.values()].sort(
    (a, b) => new Date(a.earnedAt) - new Date(b.earnedAt),
  );
}

function earlierDate(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return new Date(a) <= new Date(b) ? a : b;
}

/**
 * Merge one game's progress documents.
 * Best stars / best score / best accuracy per stage, attempts added together,
 * unlock level = the higher of the two. Pure — returns the fields to $set.
 */
export function mergeProgressDocs(targetDoc, guestDoc, gameSlug) {
  const maxStage = getGame(gameSlug)?.stages.length || 5;
  const stages = new Map();

  for (const record of targetDoc?.stages || []) {
    stages.set(Number(record.stage), {
      stage: Number(record.stage),
      stars: Number(record.stars) || 0,
      bestScore: Number(record.bestScore) || 0,
      bestAccuracy: Number(record.bestAccuracy) || 0,
      attempts: Number(record.attempts) || 0,
      completedAt: record.completedAt || null,
    });
  }

  for (const record of guestDoc?.stages || []) {
    const stage = Number(record.stage);
    const current = stages.get(stage);
    if (!current) {
      stages.set(stage, {
        stage,
        stars: Number(record.stars) || 0,
        bestScore: Number(record.bestScore) || 0,
        bestAccuracy: Number(record.bestAccuracy) || 0,
        attempts: Number(record.attempts) || 0,
        completedAt: record.completedAt || null,
      });
      continue;
    }
    current.stars = Math.max(current.stars, Number(record.stars) || 0);
    current.bestScore = Math.max(current.bestScore, Number(record.bestScore) || 0);
    current.bestAccuracy = Math.max(
      current.bestAccuracy,
      Number(record.bestAccuracy) || 0,
    );
    current.attempts += Number(record.attempts) || 0;
    current.completedAt = earlierDate(current.completedAt, record.completedAt);
  }

  const unlockedStage = Math.min(
    maxStage,
    Math.max(
      Math.max(1, Number(targetDoc?.unlockedStage) || 1),
      Math.max(1, Number(guestDoc?.unlockedStage) || 1),
    ),
  );

  return {
    unlockedStage,
    stages: [...stages.values()].sort((a, b) => a.stage - b.stage),
  };
}

/** Cut-off date for "inactive for N days". */
export function guestInactiveCutoff(days = GUEST_INACTIVITY_DAYS, now = new Date()) {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}
