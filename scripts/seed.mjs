import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User, Question, Progress, Attempt, QuizRun } from "../lib/models.js";
import { getStage } from "../lib/games.js";
import {
  DEMO_ATTEMPTS,
  DEMO_PROGRESS,
  DEMO_STUDENTS,
  DEMO_STUDENT_PASSWORD,
  DEMO_TEACHERS,
  SEED_QUESTIONS,
} from "../lib/seed-data.js";

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || "eduquest";

if (!MONGODB_URI) {
  console.error("MONGODB_URI is missing. Run with: npm run seed (uses .env.local)");
  process.exit(1);
}

function daysAgo(days, hourOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(Math.max(0, 18 - hourOffset), 15, 0, 0);
  return date;
}

async function run() {
  await mongoose.connect(MONGODB_URI, {
    dbName: MONGODB_DB,
    serverSelectionTimeoutMS: 15000,
  });
  console.log(`Connected to database "${MONGODB_DB}".`);

  await Promise.all([
    User.init(),
    Question.init(),
    Progress.init(),
    Attempt.init(),
    QuizRun.init(),
  ]);

  const studentHash = await bcrypt.hash(DEMO_STUDENT_PASSWORD, 10);
  const teacherHash = process.env.DEMO_TEACHER_PASSWORD
    ? await bcrypt.hash(process.env.DEMO_TEACHER_PASSWORD, 10)
    : null;

  const teacherDocs = [];
  for (const [index, teacher] of DEMO_TEACHERS.entries()) {
    const doc = await User.findOneAndUpdate(
      { email: teacher.email },
      {
        $set: {
          name: teacher.name,
          email: teacher.email,
          ...(teacherHash ? { passwordHash: teacherHash } : {}),
          role: "teacher",
          grade: "Faculty",
          avatar: teacher.avatar,
          xp: teacher.xp,
          coins: 0,
          totalScore: teacher.totalScore,
          badges: teacher.badgeIds.map((id, badgeIndex) => ({
            id,
            earnedAt: daysAgo(12 - badgeIndex, index),
          })),
          lastActiveAt: daysAgo(index, 1),
        },
        $setOnInsert: { createdAt: daysAgo(90 - index * 5) },
        ...(teacherHash ? {} : { $unset: { passwordHash: 1 } }),
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).lean();
    teacherDocs.push(doc);
  }

  const leadTeacher = teacherDocs[0];
  const studentDocs = new Map();

  for (const [index, student] of DEMO_STUDENTS.entries()) {
    const doc = await User.findOneAndUpdate(
      { email: student.email },
      {
        $set: {
          name: student.name,
          email: student.email,
          passwordHash: studentHash,
          role: "student",
          grade: student.grade,
          avatar: student.avatar,
          xp: student.xp,
          coins: student.coins,
          totalScore: student.totalScore,
          badges: student.badgeIds.map((id, badgeIndex) => ({
            id,
            earnedAt: daysAgo(14 - badgeIndex * 2, index),
          })),
          lastActiveAt: daysAgo(index % 3, index),
        },
        $setOnInsert: { createdAt: daysAgo(60 - index * 3) },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).lean();
    studentDocs.set(student.key, doc);
  }

  let questionCount = 0;
  for (const question of SEED_QUESTIONS) {
    await Question.findOneAndUpdate(
      { code: question.code },
      {
        $set: {
          gameSlug: question.gameSlug,
          stage: question.stage,
          topic: question.topic,
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          difficulty: question.difficulty,
          order: question.order,
          isSeed: true,
          isActive: true,
          createdBy: leadTeacher._id,
        },
        $setOnInsert: { code: question.code },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    questionCount += 1;
  }

  const demoUserIds = [...studentDocs.values()].map((doc) => doc._id);

  await Attempt.deleteMany({ seedKey: { $regex: /^seed:/ } });
  await QuizRun.deleteMany({ userId: { $in: demoUserIds } });
  await Progress.deleteMany({ userId: { $in: demoUserIds } });

  let attemptCount = 0;
  for (const student of DEMO_STUDENTS) {
    const doc = studentDocs.get(student.key);
    const progressTemplate = DEMO_PROGRESS[student.key] || {};
    const progressDocs = [];

    for (const slug of ["science-forest", "math-kingdom"]) {
      const template = progressTemplate[slug] || { unlockedStage: 1, stages: [] };
      progressDocs.push({
        userId: doc._id,
        gameSlug: slug,
        unlockedStage: template.unlockedStage,
        stages: template.stages.map((stage) => ({
          ...stage,
          completedAt: stage.stars > 0 ? daysAgo(6 - stage.stage, 2) : null,
        })),
      });
    }
    if (progressDocs.length) await Progress.insertMany(progressDocs);

    const attempts = DEMO_ATTEMPTS[student.key] || [];
    for (const [index, attempt] of attempts.entries()) {
      const stage = getStage(attempt.gameSlug, attempt.stage);
      await Attempt.create({
        userId: doc._id,
        gameSlug: attempt.gameSlug,
        stage: attempt.stage,
        stageTitle: stage?.title || "",
        score: attempt.score,
        correctCount: attempt.correctCount,
        totalQuestions: attempt.totalQuestions,
        accuracy: attempt.accuracy,
        xpEarned: attempt.xpEarned,
        coinsEarned: attempt.coinsEarned,
        stars: attempt.stars,
        durationSec: attempt.durationSec,
        seedKey: `seed:${student.key}:${index}`,
        createdAt: daysAgo(attempt.daysAgo, index + 1),
      });
      attemptCount += 1;
    }
  }

  console.log(`Seeded ${DEMO_TEACHERS.length} teachers, ${DEMO_STUDENTS.length} students.`);
  console.log(`Seeded ${questionCount} questions and ${attemptCount} recent activity records.`);
  console.log("");
  console.log("Demo accounts");
  console.log(`  Student: alex@eduquest.app / ${DEMO_STUDENT_PASSWORD}`);
  console.log(
    teacherHash
      ? "  Teacher demo account uses DEMO_TEACHER_PASSWORD."
      : "  Teacher demo accounts were seeded without passwords; set DEMO_TEACHER_PASSWORD for local demos.",
  );
}

run()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
