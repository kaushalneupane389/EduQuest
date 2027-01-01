import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { Attempt, Progress } from "@/lib/models";
import { apiHandler, requireStudent } from "@/lib/api";
import { BADGES, getGame } from "@/lib/games";
import { summarizeAllGames } from "@/lib/progress";

export const GET = apiHandler(async () => {
  const user = await requireStudent();
  await connectDB();

  const [progressDocs, attempts, performanceRows, attemptsCount] = await Promise.all([
    Progress.find({ userId: user.id }).lean(),
    Attempt.find({ userId: user.id }).sort({ createdAt: -1 }).limit(12).lean(),
    Attempt.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(user.id) } },
      {
        $group: {
          _id: null,
          gamesPlayed: { $sum: 1 },
          correctAnswers: { $sum: "$correctCount" },
          totalAnswers: { $sum: "$totalQuestions" },
        },
      },
    ]),
    Attempt.countDocuments({ userId: user.id }),
  ]);

  const perf = performanceRows[0] || {
    gamesPlayed: 0,
    correctAnswers: 0,
    totalAnswers: 0,
  };
  const accuracy = perf.totalAnswers
    ? Math.round((perf.correctAnswers / perf.totalAnswers) * 100)
    : 0;

  const games = summarizeAllGames(progressDocs);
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
    accuracy: attempt.accuracy,
    xpEarned: attempt.xpEarned,
    coinsEarned: attempt.coinsEarned,
    stars: attempt.stars,
    durationSec: attempt.durationSec,
    createdAt: attempt.createdAt,
  }));

  return Response.json({
    user,
    totals: {
      totalGames: attemptsCount,
      totalScore: user.totalScore,
      badgesEarned: badges.filter((badge) => badge.earned).length,
      totalBadges: badges.length,
      coins: user.coins,
    },
    performance: {
      accuracy,
      correctAnswers: perf.correctAnswers,
      incorrectAnswers: Math.max(0, perf.totalAnswers - perf.correctAnswers),
      totalAnswers: perf.totalAnswers,
    },
    games,
    recentActivity,
    badges,
  });
});
