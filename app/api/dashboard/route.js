import { connectDB } from "@/lib/mongodb";
import { Attempt, Progress } from "@/lib/models";
import { apiHandler, requireStudent } from "@/lib/api";
import { BADGES, getGame } from "@/lib/games";
import { pickNextQuest, summarizeAllGames } from "@/lib/progress";

export const GET = apiHandler(async () => {
  const user = await requireStudent();
  await connectDB();

  const [progressDocs, attempts] = await Promise.all([
    Progress.find({ userId: user.id }).lean(),
    Attempt.find({ userId: user.id }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const games = summarizeAllGames(progressDocs);
  const nextQuest = pickNextQuest(games);
  const earnedMap = new Map(
    (user.badges || []).map((badge) => [badge.id, badge.earnedAt]),
  );

  const badges = BADGES.map((badge) => ({
    ...badge,
    earned: earnedMap.has(badge.id),
    earnedAt: earnedMap.get(badge.id) || null,
  }));

  const recentActivity = attempts.map((attempt) => ({
    id: String(attempt._id),
    gameSlug: attempt.gameSlug,
    gameTitle: getGame(attempt.gameSlug)?.title || "Quest",
    stage: attempt.stage,
    stageTitle: attempt.stageTitle,
    score: attempt.score,
    correctCount: attempt.correctCount,
    totalQuestions: attempt.totalQuestions,
    xpEarned: attempt.xpEarned,
    stars: attempt.stars,
    createdAt: attempt.createdAt,
  }));

  return Response.json({
    user,
    nextQuest,
    games,
    recentActivity,
    badges,
  });
});
