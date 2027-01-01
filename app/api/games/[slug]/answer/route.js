import { connectDB } from "@/lib/mongodb";
import { Question, QuizRun } from "@/lib/models";
import {
  ApiError,
  apiHandler,
  isValidObjectId,
  readJson,
  requireStudent,
} from "@/lib/api";
import { COINS_PER_CORRECT, XP_PER_CORRECT } from "@/lib/games";
import { hasQuestionTimedOut } from "@/lib/quiz-rules";

export const POST = apiHandler(async (request, { params }) => {
  const user = await requireStudent();
  const { slug } = await params;
  const body = await readJson(request);
  const { runId, questionId } = body;

  if (!isValidObjectId(runId) || !isValidObjectId(questionId)) {
    throw new ApiError("That answer could not be checked. Please try again.", 400);
  }

  await connectDB();
  const run = await QuizRun.findOne({ _id: runId, userId: user.id });
  if (!run) throw new ApiError("This quest could not be found.", 404);
  if (run.gameSlug !== slug) {
    throw new ApiError("This quest does not match that adventure.", 400);
  }
  if (run.status === "completed") {
    throw new ApiError("This quest is already finished.", 409);
  }
  if (run.status !== "in_progress") {
    throw new ApiError("This quest is being scored. Please wait a moment.", 409);
  }
  if (new Date(run.expiresAt).getTime() < Date.now()) {
    throw new ApiError("This quest timed out. Start a fresh one from the map.", 410);
  }

  const inRun = run.questionIds.some((id) => String(id) === questionId);
  if (!inRun) throw new ApiError("That question is not part of this quest.", 400);

  const question = await Question.findById(questionId).lean();
  if (!question) throw new ApiError("That question could not be found.", 404);

  const buildPayload = (answer) => ({
    questionId,
    selectedIndex: answer.selectedIndex,
    correct: answer.correct,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
    xp: answer.xp,
    coins: answer.coins,
    answeredCount: run.answers.length,
    totalQuestions: run.questionIds.length,
  });

  const existing = run.answers.find((answer) => String(answer.questionId) === questionId);
  if (existing) {
    return Response.json(buildPayload(existing));
  }

  const expectedQuestionId = run.questionIds[run.answers.length];
  if (String(expectedQuestionId) !== questionId) {
    throw new ApiError("Answer the questions in the order they appear.", 409);
  }

  const questionStartedAt = run.answers.length
    ? new Date(run.currentQuestionStartedAt || run.answers[run.answers.length - 1].answeredAt).getTime()
    : new Date(run.currentQuestionStartedAt || run.startedAt).getTime();
  const timedOut = hasQuestionTimedOut(questionStartedAt);

  const numericIndex = Number(body.selectedIndex);
  const submittedIndex =
    Number.isInteger(numericIndex) && numericIndex >= -1 && numericIndex <= 3
      ? numericIndex
      : -1;
  const selectedIndex = timedOut ? -1 : submittedIndex;
  const correct = selectedIndex === question.correctIndex;
  const xp = correct ? XP_PER_CORRECT : 0;
  const coins = correct ? COINS_PER_CORRECT : 0;

  const updated = await QuizRun.findOneAndUpdate(
    {
      _id: runId,
      userId: user.id,
      status: "in_progress",
      "answers.questionId": { $ne: question._id },
    },
    {
      $push: {
        answers: {
          questionId: question._id,
          selectedIndex,
          correct,
          xp,
          coins,
          answeredAt: new Date(),
        },
      },
      $set: { currentQuestionStartedAt: null },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    const latest = await QuizRun.findById(runId).lean();
    const prior = latest?.answers?.find(
      (answer) => String(answer.questionId) === questionId,
    );
    if (prior) {
      return Response.json({
        questionId,
        selectedIndex: prior.selectedIndex,
        correct: prior.correct,
        correctIndex: question.correctIndex,
        explanation: question.explanation,
        xp: prior.xp,
        coins: prior.coins,
        answeredCount: latest.answers.length,
        totalQuestions: latest.questionIds.length,
      });
    }
    throw new ApiError("We couldn't record that answer. Please try again.", 409);
  }

  return Response.json({
    questionId,
    selectedIndex,
    correct,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
    xp,
    coins,
    answeredCount: updated.answers.length,
    totalQuestions: updated.questionIds.length,
  });
});
