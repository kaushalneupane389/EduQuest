import mongoose from "mongoose";

const { Schema, models, model } = mongoose;

const BadgeSchema = new Schema(
  {
    id: { type: String, required: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Guests have no email or password until they save their progress.
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, select: false },
    // Guests play without an account: no login, hidden from the leaderboard
    // and from teacher reports, and removed after 180 days of inactivity.
    isGuest: { type: Boolean, default: false, index: true },
    upgradedAt: { type: Date, default: null },
    // Bumped on logout / password change so older session cookies stop working.
    sessionVersion: { type: Number, default: 0 },
    role: {
      type: String,
      enum: ["student", "teacher"],
      default: "student",
      index: true,
    },
    grade: { type: String, default: "Grade 5", trim: true, maxlength: 30 },
    avatar: { type: String, default: "fox" },
    xp: { type: Number, default: 0, min: 0 },
    coins: { type: Number, default: 0, min: 0 },
    totalScore: { type: Number, default: 0, min: 0 },
    badges: { type: [BadgeSchema], default: [] },
    lastActiveAt: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

// Email is unique only among real accounts. Guests have no email field at all,
// so a partial index keeps them out of the uniqueness check. The old plain
// unique index is removed by scripts/migrate-guest-index.mjs.
UserSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { email: { $type: "string" } },
    name: "email_1",
  },
);
// Supports the "delete guests inactive for 180 days" cleanup.
UserSchema.index({ isGuest: 1, lastActiveAt: 1 });

const QuestionSchema = new Schema(
  {
    code: { type: String, unique: true, index: true },
    gameSlug: {
      type: String,
      required: true,
      enum: ["science-forest", "math-kingdom"],
      index: true,
    },
    stage: { type: Number, required: true, min: 1, max: 5 },
    topic: { type: String, required: true, trim: true, maxlength: 60 },
    prompt: { type: String, required: true, trim: true, maxlength: 500 },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (value) =>
          Array.isArray(value) &&
          value.length === 4 &&
          value.every((item) => typeof item === "string" && item.trim().length > 0),
        message: "A question needs exactly four non-empty options.",
      },
    },
    correctIndex: { type: Number, required: true, min: 0, max: 3 },
    explanation: { type: String, required: true, trim: true, maxlength: 700 },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    isSeed: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 99 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, versionKey: false },
);

QuestionSchema.index({ gameSlug: 1, stage: 1, isActive: 1, order: 1 });

const ProgressSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    gameSlug: { type: String, required: true },
    unlockedStage: { type: Number, default: 1, min: 1, max: 5 },
    stages: {
      type: [
        new Schema(
          {
            stage: { type: Number, required: true },
            stars: { type: Number, default: 0, min: 0, max: 3 },
            bestScore: { type: Number, default: 0, min: 0 },
            bestAccuracy: { type: Number, default: 0, min: 0, max: 100 },
            attempts: { type: Number, default: 0, min: 0 },
            completedAt: { type: Date, default: null },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true, versionKey: false },
);

ProgressSchema.index({ userId: 1, gameSlug: 1 }, { unique: true });

const AttemptSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    gameSlug: { type: String, required: true },
    stage: { type: Number, required: true },
    stageTitle: { type: String, default: "" },
    score: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
    xpEarned: { type: Number, default: 0 },
    coinsEarned: { type: Number, default: 0 },
    stars: { type: Number, default: 0 },
    durationSec: { type: Number, default: 0 },
    seedKey: { type: String },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false },
);

AttemptSchema.index({ userId: 1, createdAt: -1 });
AttemptSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

const QuizRunSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    gameSlug: { type: String, required: true },
    stage: { type: Number, required: true },
    questionIds: [{ type: Schema.Types.ObjectId, ref: "Question", required: true }],
    answers: {
      type: [
        new Schema(
          {
            questionId: { type: Schema.Types.ObjectId, required: true },
            selectedIndex: { type: Number, default: -1 },
            correct: { type: Boolean, default: false },
            xp: { type: Number, default: 0 },
            coins: { type: Number, default: 0 },
            answeredAt: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ["in_progress", "processing", "completed", "abandoned"],
      default: "in_progress",
      index: true,
    },
    result: { type: Schema.Types.Mixed, default: null },
    startedAt: { type: Date, default: Date.now },
    currentQuestionStartedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

QuizRunSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
QuizRunSchema.index({ userId: 1, status: 1 });

const RateLimitSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
    resetAt: { type: Date, required: true, expires: 0 },
  },
  { versionKey: false },
);

export const User = models.User || model("User", UserSchema);
export const Question = models.Question || model("Question", QuestionSchema);
export const Progress = models.Progress || model("Progress", ProgressSchema);
export const Attempt = models.Attempt || model("Attempt", AttemptSchema);
export const QuizRun = models.QuizRun || model("QuizRun", QuizRunSchema);
export const RateLimit = models.RateLimit || model("RateLimit", RateLimitSchema);
