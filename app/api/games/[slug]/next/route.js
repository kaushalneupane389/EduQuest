import { connectDB } from "@/lib/mongodb";
import { QuizRun } from "@/lib/models";
import {
  ApiError,
  apiHandler,
  isValidObjectId,
  readJson,
  requireStudent,
} from "@/lib/api";

export const POST = apiHandler(async (request, { params }) => {
  const user = await requireStudent();
  const { slug } = await params;
  const { runId, questionId } = await readJson(request);
  if (!isValidObjectId(runId) || !isValidObjectId(questionId)) {
    throw new ApiError("That question could not be opened. Please try again.", 400);
  }

  await connectDB();
  const run = await QuizRun.findOne({ _id: runId, userId: user.id });
  if (!run) throw new ApiError("This quest could not be found.", 404);
  if (run.gameSlug !== slug) {
    throw new ApiError("This quest does not match that adventure.", 400);
  }
  if (run.status !== "in_progress") {
    throw new ApiError("This quest is no longer in progress.", 409);
  }
  if (new Date(run.expiresAt).getTime() < Date.now()) {
    throw new ApiError("This quest timed out. Start a fresh one from the map.", 410);
  }

  const expectedQuestion = run.questionIds[run.answers.length];
  if (!expectedQuestion || String(expectedQuestion) !== questionId) {
    throw new ApiError("That question is not next in this quest.", 409);
  }
  if (run.currentQuestionStartedAt) return Response.json({ ok: true });

  const startedAt = new Date();
  const updated = await QuizRun.findOneAndUpdate(
    {
      _id: runId,
      userId: user.id,
      status: "in_progress",
      currentQuestionStartedAt: null,
      "answers.questionId": expectedQuestion,
    },
    { $set: { currentQuestionStartedAt: startedAt } },
    { returnDocument: "after" },
  );
  if (updated?.currentQuestionStartedAt) return Response.json({ ok: true });

  const latest = await QuizRun.findOne({ _id: runId, userId: user.id }).lean();
  if (latest?.status === "in_progress" && latest?.currentQuestionStartedAt) {
    return Response.json({ ok: true });
  }
  throw new ApiError("We couldn't open the next question. Please try again.", 409);
});
