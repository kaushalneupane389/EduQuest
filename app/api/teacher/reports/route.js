import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { Attempt, Question, User } from "@/lib/models";
import { apiHandler, requireTeacher } from "@/lib/api";
import { getAvatar, getLevelInfo } from "@/lib/games";

export const GET = apiHandler(async () => {
  await requireTeacher();
  await connectDB();

  // Guests never show up in class reports or totals.
  const students = await User.find({ role: "student", isGuest: { $ne: true } })
    .sort({ xp: -1, totalScore: -1, name: 1 })
    .lean();
  const studentIds = students.map((student) => student._id);

  const [rows, totalQuestions] = await Promise.all([
    Attempt.aggregate([
      { $match: { userId: { $in: studentIds } } },
      {
        $group: {
          _id: "$userId",
          attempts: { $sum: 1 },
          correct: { $sum: "$correctCount" },
          questions: { $sum: "$totalQuestions" },
        },
      },
    ]),
    Question.countDocuments(),
  ]);

  const statsByUser = new Map(rows.map((row) => [String(row._id), row]));
  let totalAttempts = 0;
  let totalCorrect = 0;
  let totalAnswers = 0;

  const studentRows = students.map((student) => {
    const stat = statsByUser.get(String(student._id)) || {
      attempts: 0,
      correct: 0,
      questions: 0,
    };
    totalAttempts += stat.attempts;
    totalCorrect += stat.correct;
    totalAnswers += stat.questions;

    const avatar = getAvatar(student.avatar);
    const level = getLevelInfo(student.xp || 0);
    return {
      id: String(student._id),
      name: student.name,
      email: student.email,
      avatar: student.avatar,
      avatarEmoji: avatar.emoji,
      avatarColor: avatar.color,
      grade: student.grade,
      level: level.level,
      xp: Number(student.xp) || 0,
      totalScore: Number(student.totalScore) || 0,
      badgesCount: (student.badges || []).length,
      gamesPlayed: stat.attempts,
      accuracy: stat.questions ? Math.round((stat.correct / stat.questions) * 100) : 0,
      lastActiveAt: student.lastActiveAt || student.createdAt,
    };
  });

  return Response.json({
    summary: {
      totalStudents: students.length,
      totalQuestions,
      totalAttempts,
      avgAccuracy: totalAnswers ? Math.round((totalCorrect / totalAnswers) * 100) : 0,
    },
    students: studentRows,
  });
});
