import { connectDB } from "@/lib/mongodb";
import { Question } from "@/lib/models";
import {
  ApiError,
  apiHandler,
  isValidObjectId,
  readJson,
  requireTeacher,
} from "@/lib/api";
import { questionSchema, validationError } from "@/lib/validation";
import { serializeQuestion } from "@/lib/serialize";

export const PATCH = apiHandler(async (request, { params }) => {
  await requireTeacher();
  const { id } = await params;
  if (!isValidObjectId(id)) throw new ApiError("That question could not be found.", 404);

  const body = await readJson(request);
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fields } = validationError(parsed.error);
    throw new ApiError(message, 400, fields);
  }

  await connectDB();
  const updated = await Question.findByIdAndUpdate(
    id,
    { $set: parsed.data },
    { returnDocument: "after" },
  ).lean();

  if (!updated) throw new ApiError("That question could not be found.", 404);
  return Response.json({ question: serializeQuestion(updated) });
});

export const DELETE = apiHandler(async (_request, { params }) => {
  await requireTeacher();
  const { id } = await params;
  if (!isValidObjectId(id)) throw new ApiError("That question could not be found.", 404);

  await connectDB();
  const deleted = await Question.findByIdAndDelete(id).lean();
  if (!deleted) throw new ApiError("That question could not be found.", 404);
  return Response.json({ ok: true, id });
});
