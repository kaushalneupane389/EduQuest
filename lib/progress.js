import { GAME_CATALOG, getGame } from "./games";

export function buildStageStates(game, progressDoc) {
  const unlockedStage = progressDoc?.unlockedStage || 1;
  const records = new Map(
    (progressDoc?.stages || []).map((item) => [Number(item.stage), item]),
  );

  return game.stages.map((stage) => {
    const record = records.get(stage.id);
    const unlocked = stage.id <= unlockedStage;
    const stars = Number(record?.stars) || 0;
    const completed = stars > 0;
    return {
      ...stage,
      unlocked,
      completed,
      stars,
      bestScore: Number(record?.bestScore) || 0,
      bestAccuracy: Number(record?.bestAccuracy) || 0,
      attempts: Number(record?.attempts) || 0,
      state: completed ? "completed" : unlocked ? "current" : "locked",
    };
  });
}

export function summarizeGame(game, progressDoc) {
  const stages = buildStageStates(game, progressDoc);
  const completedCount = stages.filter((stage) => stage.completed).length;
  const stars = stages.reduce((sum, stage) => sum + stage.stars, 0);
  const nextStage = stages.find((stage) => stage.unlocked && !stage.completed) || null;
  const totalAttempts = stages.reduce((sum, stage) => sum + stage.attempts, 0);
  const bestScore = stages.reduce((sum, stage) => sum + stage.bestScore, 0);

  return {
    slug: game.slug,
    title: game.title,
    tagline: game.tagline,
    description: game.description,
    image: game.image,
    emoji: game.emoji,
    theme: game.theme,
    accent: game.accent,
    accentDark: game.accentDark,
    soft: game.soft,
    gradient: game.gradient,
    stages,
    completedCount,
    totalStages: game.stages.length,
    stars,
    totalStars: game.stages.length * 3,
    unlockedStage: progressDoc?.unlockedStage || 1,
    nextStage,
    allCompleted: completedCount === game.stages.length,
    totalAttempts,
    bestScore,
    progressPercent: Math.round((completedCount / game.stages.length) * 100),
  };
}

export function summarizeAllGames(progressDocs) {
  const bySlug = new Map(progressDocs.map((doc) => [doc.gameSlug, doc]));
  return GAME_CATALOG.map((game) => summarizeGame(game, bySlug.get(game.slug)));
}

export function pickNextQuest(gameSummaries) {
  for (const game of gameSummaries) {
    if (game.nextStage) {
      return {
        gameSlug: game.slug,
        gameTitle: game.title,
        gameImage: game.image,
        theme: game.theme,
        accent: game.accent,
        gradient: game.gradient,
        stage: game.nextStage.id,
        stageTitle: game.nextStage.title,
        stageBlurb: game.nextStage.blurb,
        stageEmoji: game.nextStage.emoji,
        label: game.completedCount > 0 ? "Continue quest" : "Start quest",
      };
    }
  }

  const first = gameSummaries[0];
  if (!first) return null;
  const replay = [...first.stages].sort((a, b) => a.stars - b.stars)[0];
  return {
    gameSlug: first.slug,
    gameTitle: first.title,
    gameImage: first.image,
    theme: first.theme,
    accent: first.accent,
    gradient: first.gradient,
    stage: replay.id,
    stageTitle: replay.title,
    stageBlurb: replay.blurb,
    stageEmoji: replay.emoji,
    label: "Replay to earn 3 stars",
  };
}

export function evaluateNewBadges({
  existingBadgeIds,
  gameSlug,
  progressDocs,
  xp,
  coins,
  totalQuestions,
  perfect,
  passed,
}) {
  const existing = new Set(existingBadgeIds || []);
  const earned = [];
  const add = (id) => {
    if (!existing.has(id) && !earned.some((badge) => badge.id === id)) {
      earned.push({ id, earnedAt: new Date() });
    }
  };

  if (totalQuestions > 0) add("first-quest");
  if (perfect) add("perfect-score");
  if (passed && gameSlug === "science-forest") add("science-star");
  if (passed && gameSlug === "math-kingdom") add("math-wizard");

  const completedIn = (slug) => {
    const doc = progressDocs.find((item) => item.gameSlug === slug);
    return (doc?.stages || []).filter((stage) => stage.stars > 0).length;
  };

  const scienceGame = getGame("science-forest");
  const mathGame = getGame("math-kingdom");
  if (scienceGame && completedIn("science-forest") >= scienceGame.stages.length) {
    add("forest-keeper");
  }
  if (mathGame && completedIn("math-kingdom") >= mathGame.stages.length) {
    add("kingdom-champion");
  }
  if (xp >= 2000) add("level-5");
  if (coins >= 200) add("coin-collector");

  return earned;
}
