import { getSessionUser } from "./auth";

export class ApiError extends Error {
  constructor(message, status = 400, fields = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

export function apiHandler(handler) {
  return async function wrapped(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        const body = { error: error.message };
        if (error.fields) body.fields = error.fields;
        return Response.json(body, { status: error.status });
      }
      console.error("[api] Unexpected error:", error);
      return Response.json(
        { error: "Something went wrong on our side. Please try again." },
        { status: 500 },
      );
    }
  };
}

export async function readJson(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("Invalid request body.", 400);
    }
    return body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Invalid request body.", 400);
  }
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new ApiError("Your session has ended. Please log in again.", 401);
  }
  return user;
}

export async function requireStudent() {
  const user = await requireUser();
  if (user.role !== "student") {
    throw new ApiError(
      "Student accounts only. Log in as a student to play quests.",
      403,
    );
  }
  return user;
}

export async function requireTeacher() {
  const user = await requireUser();
  if (user.role !== "teacher") {
    throw new ApiError("Teacher access is required for this page.", 403);
  }
  return user;
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(value) {
  return /^[a-f\d]{24}$/i.test(String(value || ""));
}
