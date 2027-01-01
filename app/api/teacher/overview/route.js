import { connectDB } from "@/lib/mongodb";
import { Attempt, Question, User } from "@/lib/models";
import { apiHandler, requireTeacher } from "@/lib/api";
import { GAME_CATALOG, getAvatar, getLevelInfo } from "@/lib/games";
import { serializeQuestion } from "@/lib/serialize";

export const GET = apiHandler(async () => {
  const user = await requireTeacher();
  await connectDB();

  const [totalQuestions, totalStudents, totalAttempts, accuracyRows, byGame, recentQuestions, topStudents] =
    await Promise.all([
      Question.countDocuments(),
      User.countDocuments({ role: "student" }),
      Attempt.countDocuments(),
      Attempt.aggregate([
        { $group: { _id: null, avg: { $avg: "$accuracy" } } },
      ]),
      Question.aggregate([{ $group: { _id: "$gameSlug", count: { $sum: 1 } } }]),
      Question.find().sort({ updatedAt: -1 }).limit(4).lean(),
      User.find({ role: "student" })
        .sort({ totalScore: -1, xp: -1, name: 1 })
        .limit(5)
        .lean(),
    ]);

  const countMap = new Map(byGame.map((row) => [row._id, row.count]));
  const questionsByGame = GAME_CATALOG.map((game) => ({
    slug: game.slug,
    title: game.title,
    emoji: game.emoji,
    accent: game.accent,
    soft: game.soft,
    count: countMap.get(game.slug) || 0,
  }));

  const avgAccuracy = accuracyRows[0]?.avg
    ? Math.round(accuracyRows[0].avg)
    : 0;

  return Response.json({
    user,
    stats: {
      totalQuestions,
      totalStudents,
      totalAttempts,
      avgAccuracy,
    },
    questionsByGame,
    recentQuestions: recentQuestions.map(serializeQuestion),
    topStudents: topStudents.map((student, index) => {
      const avatar = getAvatar(student.avatar);
      const level = getLevelInfo(student.xp || 0);
      return {
        rank: index + 1,
        id: String(student._id),
        name: student.name,
        avatar: student.avatar,
        avatarEmoji: avatar.emoji,
        avatarColor: avatar.color,
        level: level.level,
        score: student.totalScore || 0,
        grade: student.grade,
      };
    }),
  });
});
