import test from "node:test";
import assert from "node:assert/strict";
import { getStageRewards, hasQuestionTimedOut } from "../lib/quiz-rules.js";

test("server timer expires a question after 30 seconds", () => {
  const startedAt = new Date("2026-01-01T00:00:00.000Z");
  assert.equal(hasQuestionTimedOut(startedAt, startedAt.getTime() + 30_000), false);
  assert.equal(hasQuestionTimedOut(startedAt, startedAt.getTime() + 30_001), true);
});

test("only the first passing attempt awards stage rewards", () => {
  assert.deepEqual(
    getStageRewards({ passed: true, alreadyPassed: false, correctCount: 4, perfect: true }),
    { xp: 60, coins: 20, score: 40 },
  );
  assert.deepEqual(
    getStageRewards({ passed: true, alreadyPassed: true, correctCount: 4, perfect: true }),
    { xp: 0, coins: 0, score: 0 },
  );
  assert.deepEqual(
    getStageRewards({ passed: false, alreadyPassed: false, correctCount: 1, perfect: false }),
    { xp: 0, coins: 0, score: 0 },
  );
});
