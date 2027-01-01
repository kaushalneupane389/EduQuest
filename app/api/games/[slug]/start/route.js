import { connectDB } from "@/lib/mongodb";
import { Progress, Question, QuizRun } from "@/lib/models";
import { ApiError, apiHandler, readJson, requireStudent } from "@/lib/api";
import {
  QUESTIONS_PER_RUN,
  QUESTION_TIME_SECONDS,
  COINS_PER_CORRECT,
  XP_PER_CORRECT,
  getGame,
  getPassMark,
  getStage,
} from "@/lib/games";

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const POST = apiHandler(async (request, { params }) => {
  const user = await requireStudent();
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) throw new ApiError("That adventure could not be found.", 404);

  const body = await readJson(request);
  const stageId = Number(body.stage);
  const stage = getStage(slug, stageId);
  if (!Number.isInteger(stageId) || !stage) {
    throw new ApiError("That stage does not exist.", 404);
  }

  await connectDB();
  const progressDoc = await Progress.findOne({
    userId: user.id,
    gameSlug: slug,
  }).lean();
  const unlockedStage = progressDoc?.unlockedStage || 1;
  if (stageId > unlockedStage) {
    throw new ApiError(
      `Finish Stage ${stageId - 1} first to unlock ${stage.title}.`,
      403,
    );
  }

  const pool = await Question.find({
    gameSlug: slug,
    stage: stageId,
    isActive: true,
  })
    .sort({ order: 1, _id: 1 })
    .lean();

  if (!pool.length) {
    throw new ApiError(
      "No questions are ready for this stage yet. Ask your teacher to add some!",
      409,
    );
  }

  const picked = shuffle(pool).slice(0, QUESTIONS_PER_RUN);
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + 2 * 60 * 60 * 1000);

  const run = await QuizRun.create({
    userId: user.id,
    gameSlug: slug,
    stage: stageId,
    questionIds: picked.map((question) => question._id),
    answers: [],
    status: "in_progress",
    startedAt,
    currentQuestionStartedAt: startedAt,
    expiresAt,
  });

  return Response.json(
    {
      runId: String(run._id),
      game: {
        slug: game.slug,
        title: game.title,
        tagline: game.tagline,
        image: game.image,
        emoji: game.emoji,
        theme: game.theme,
        accent: game.accent,
        accentDark: game.accentDark,
        soft: game.soft,
        gradient: game.gradient,
        totalStages: game.stages.length,
      },
      stage,
      totalQuestions: picked.length,
      passMark: getPassMark(picked.length),
      timePerQuestion: QUESTION_TIME_SECONDS,
      xpPerCorrect: XP_PER_CORRECT,
      coinsPerCorrect: COINS_PER_CORRECT,
      questions: picked.map((question) => ({
        id: String(question._id),
        prompt: question.prompt,
        options: question.options,
        difficulty: question.difficulty,
        topic: question.topic,
      })),
    },
    { status: 201 },
  );
});
