import { connectDB } from "@/lib/mongodb";
import { Attempt, Progress, QuizRun, User } from "@/lib/models";
import {
  ApiError,
  apiHandler,
  isValidObjectId,
  readJson,
  requireStudent,
} from "@/lib/api";
import { serializeUser } from "@/lib/auth";
import {
  XP_PER_CORRECT,
  getGame,
  getPassMark,
  getStarsForScore,
  getStage,
} from "@/lib/games";
import { evaluateNewBadges } from "@/lib/progress";
import { getStageRewards } from "@/lib/quiz-rules";
import mongoose from "mongoose";

export const POST = apiHandler(async (request, { params }) => {
  const user = await requireStudent();
  const { slug } = await params;
  const body = await readJson(request);
  const { runId } = body;

  if (!isValidObjectId(runId)) {
    throw new ApiError("This quest could not be found.", 400);
  }

  const game = getGame(slug);
  if (!game) throw new ApiError("That adventure could not be found.", 404);

  await connectDB();
  const existingRun = await QuizRun.findOne({ _id: runId, userId: user.id });
  if (!existingRun) throw new ApiError("This quest could not be found.", 404);
  if (existingRun.gameSlug !== slug) {
    throw new ApiError("This quest does not match that adventure.", 400);
  }
  if (existingRun.status === "completed" && existingRun.result) {
    return Response.json(existingRun.result);
  }

  const run = await QuizRun.findOneAndUpdate(
    { _id: runId, userId: user.id, status: "in_progress" },
    { $set: { status: "processing" } },
    { returnDocument: "after" },
  );
  if (!run) {
    const latest = await QuizRun.findById(runId).lean();
    if (latest?.status === "completed" && latest.result) {
      return Response.json(latest.result);
    }
    throw new ApiError(
      "This quest is already being scored. Please wait a moment and try again.",
      409,
    );
  }

  const dbSession = await mongoose.startSession();
  let responseResult;
  try {
    await dbSession.withTransaction(async () => {
    const stageId = run.stage;
    const stageMeta = getStage(slug, stageId);
    if (!stageMeta) throw new ApiError("That stage does not exist.", 404);

    const beforeProgress = await Progress.findOne({
      userId: user.id,
      gameSlug: slug,
    }).session(dbSession);
    const previousUnlocked = beforeProgress?.unlockedStage || 1;
    const alreadyPassed = Boolean(
      beforeProgress?.stages?.some(
        (item) => Number(item.stage) === stageId && item.completedAt,
      ),
    );

    const totalQuestions = run.questionIds.length;
    const correctCount = run.answers.filter((answer) => answer.correct).length;
    const passMark = getPassMark(totalQuestions);
    const passed = correctCount >= passMark;
    const perfect = totalQuestions > 0 && correctCount === totalQuestions;
    const accuracy = totalQuestions
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;
    const score = correctCount * XP_PER_CORRECT;
    const stars = getStarsForScore(correctCount, totalQuestions);
    const rewards = getStageRewards({ passed, alreadyPassed, correctCount, perfect });
    const xpEarned = rewards.xp;
    const coinsEarned = rewards.coins;
    const durationRaw = Number(body.durationSec);
    const durationSec = Number.isFinite(durationRaw)
      ? Math.max(0, Math.min(7200, Math.round(durationRaw)))
      : 0;

    let progress = beforeProgress;
    if (!progress) {
      progress = new Progress({
        userId: user.id,
        gameSlug: slug,
        unlockedStage: 1,
        stages: [],
      });
    }

    const stageIndex = progress.stages.findIndex(
      (item) => Number(item.stage) === stageId,
    );
    if (stageIndex === -1) {
      progress.stages.push({
        stage: stageId,
        stars,
        bestScore: score,
        bestAccuracy: accuracy,
        attempts: 1,
        completedAt: passed ? new Date() : null,
      });
    } else {
      const record = progress.stages[stageIndex];
      record.stars = Math.max(record.stars || 0, stars);
      record.bestScore = Math.max(record.bestScore || 0, score);
      record.bestAccuracy = Math.max(record.bestAccuracy || 0, accuracy);
      record.attempts = (record.attempts || 0) + 1;
      if (passed && !record.completedAt) record.completedAt = new Date();
    }

    const newUnlocked = passed
      ? Math.max(previousUnlocked, Math.min(stageId + 1, game.stages.length))
      : previousUnlocked;
    progress.unlockedStage = newUnlocked;
    await progress.save({ session: dbSession });

    const updatedUser = await User.findByIdAndUpdate(
      user.id,
      {
        $inc: { xp: xpEarned, coins: coinsEarned, totalScore: rewards.score },
        $set: { lastActiveAt: new Date() },
      },
      { returnDocument: "after" },
    ).session(dbSession).lean();
    if (!updatedUser) throw new ApiError("Account not found.", 404);

    const progressDocs = await Progress.find({ userId: user.id }).session(dbSession).lean();
    const newBadges = evaluateNewBadges({
      existingBadgeIds: (updatedUser.badges || []).map((badge) => badge.id),
      gameSlug: slug,
      progressDocs,
      xp: updatedUser.xp,
      coins: updatedUser.coins,
      totalQuestions,
      perfect,
      passed,
    });

    let finalUser = updatedUser;
    if (newBadges.length) {
      finalUser = await User.findByIdAndUpdate(
        user.id,
        { $push: { badges: { $each: newBadges } } },
        { returnDocument: "after" },
      ).session(dbSession).lean();
    }

    await Attempt.create([{
      userId: user.id,
      gameSlug: slug,
      stage: stageId,
      stageTitle: stageMeta.title,
      score,
      correctCount,
      totalQuestions,
      accuracy,
      xpEarned,
      coinsEarned,
      stars,
      durationSec,
    }], { session: dbSession });

    // Used by the "Save my progress" prompt shown after a guest's first quest.
    const attemptCount = await Attempt.countDocuments({ userId: user.id }).session(dbSession);

    const newlyUnlocked =
      passed && stageId < game.stages.length && previousUnlocked < stageId + 1;
    const nextStage =
      passed && stageId < game.stages.length ? stageId + 1 : null;

    const result = {
      gameSlug: slug,
      gameTitle: game.title,
      stage: stageId,
      stageTitle: stageMeta.title,
      correctCount,
      totalQuestions,
      score,
      accuracy,
      xpEarned,
      coinsEarned,
      stars,
      passed,
      perfect,
      passMark,
      newlyUnlocked,
      nextStage,
      nextStageTitle: nextStage ? getStage(slug, nextStage)?.title || null : null,
      unlockedStage: newUnlocked,
      newBadges,
      durationSec,
      isFirstQuest: attemptCount === 1,
      user: serializeUser(finalUser),
    };

    const finish = await QuizRun.updateOne(
      { _id: runId, userId: user.id, status: "processing" },
      { $set: { status: "completed", completedAt: new Date(), result } },
      { session: dbSession },
    );
    if (finish.modifiedCount !== 1) throw new Error("Could not finalize quiz run.");
    responseResult = result;
    });

    return Response.json(responseResult);
  } catch (error) {
    await QuizRun.updateOne(
      { _id: runId, userId: user.id, status: "processing" },
      { $set: { status: "in_progress" } },
    ).catch(() => {});
    throw error;
  } finally {
    await dbSession.endSession();
  }
});
