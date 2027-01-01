import { COINS_PER_CORRECT, PERFECT_BONUS_XP, QUESTION_TIME_SECONDS, XP_PER_CORRECT } from "./games.js";

export function hasQuestionTimedOut(questionStartedAt, now = Date.now()) {
  return now - new Date(questionStartedAt).getTime() > QUESTION_TIME_SECONDS * 1000;
}

export function getStageRewards({ passed, alreadyPassed, correctCount, perfect }) {
  if (!passed || alreadyPassed) return { xp: 0, coins: 0, score: 0 };
  return {
    xp: correctCount * XP_PER_CORRECT + (perfect ? PERFECT_BONUS_XP : 0),
    coins: correctCount * COINS_PER_CORRECT,
    score: correctCount * XP_PER_CORRECT,
  };
}
