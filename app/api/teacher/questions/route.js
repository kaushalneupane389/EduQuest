import { connectDB } from "@/lib/mongodb";
import { Question } from "@/lib/models";
import {
  ApiError,
  apiHandler,
  escapeRegex,
  readJson,
  requireTeacher,
} from "@/lib/api";
import { questionSchema, validationError } from "@/lib/validation";
import { serializeQuestion } from "@/lib/serialize";

export const GET = apiHandler(async (request) => {
  await requireTeacher();
  await connectDB();

  const { searchParams } = new URL(request.url);
  const game = searchParams.get("game") || "";
  const stageParam = searchParams.get("stage") || "";
  const search = (searchParams.get("q") || "").trim();

  const query = {};
  if (game === "science-forest" || game === "math-kingdom") {
    query.gameSlug = game;
  }
  const stage = Number(stageParam);
  if (Number.isInteger(stage) && stage >= 1 && stage <= 5) {
    query.stage = stage;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    query.$or = [{ prompt: regex }, { topic: regex }];
  }

  const docs = await Question.find(query)
    .sort({ gameSlug: 1, stage: 1, order: 1, createdAt: 1 })
    .limit(300)
    .lean();

  return Response.json({
    questions: docs.map(serializeQuestion),
    total: docs.length,
  });
});

export const POST = apiHandler(async (request) => {
  const teacher = await requireTeacher();
  const body = await readJson(request);
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  await connectDB();
  const data = parsed.data;

  const last = await Question.findOne({ gameSlug: data.gameSlug, stage: data.stage })
    .sort({ order: -1 })
    .select("order")
    .lean();

  const question = await Question.create({
    ...data,
    code: `custom-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}`,
    order: (last?.order || 0) + 1,
    isSeed: false,
    isActive: true,
    createdBy: teacher.id,
  });

  return Response.json(
    { question: serializeQuestion(question.toObject()) },
    { status: 201 },
  );
});
