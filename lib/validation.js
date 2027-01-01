import { z } from "zod";
import { AVATARS, GRADE_OPTIONS } from "./games";

const avatarIds = AVATARS.map((avatar) => avatar.id);

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please tell us your name (at least 2 letters).")
    .max(60, "That name is a little too long."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer.")
    .regex(/[A-Za-z]/, "Password needs at least one letter.")
    .regex(/\d/, "Password needs at least one number."),
  grade: z.enum(GRADE_OPTIONS).default("Grade 5"),
  avatar: z.enum(avatarIds).default("fox"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please tell us your name (at least 2 letters).")
    .max(60, "That name is a little too long."),
  avatar: z.enum(avatarIds),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Please enter your current password."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(72, "New password must be 72 characters or fewer.")
    .regex(/[A-Za-z]/, "New password needs at least one letter.")
    .regex(/\d/, "New password needs at least one number."),
});

export const questionSchema = z.object({
  gameSlug: z.enum(["science-forest", "math-kingdom"]),
  stage: z.coerce
    .number()
    .int("Choose a valid stage.")
    .min(1, "Choose a valid stage.")
    .max(5, "Choose a valid stage."),
  topic: z
    .string()
    .trim()
    .min(2, "Add a short topic name.")
    .max(60, "Topic must be 60 characters or fewer."),
  prompt: z
    .string()
    .trim()
    .min(5, "Write the question first.")
    .max(500, "Question must be 500 characters or fewer."),
  options: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Every answer option needs text.")
        .max(160, "Keep each option under 160 characters."),
    )
    .length(4, "A question needs exactly four options."),
  correctIndex: z.coerce
    .number()
    .int()
    .min(0, "Pick which option is correct.")
    .max(3, "Pick which option is correct."),
  explanation: z
    .string()
    .trim()
    .min(5, "Add a short explanation for the answer.")
    .max(700, "Explanation must be 700 characters or fewer."),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
});

export function validationError(error) {
  const fields = {};
  for (const issue of error.issues || []) {
    const key = issue.path?.[0];
    if (key !== undefined && !fields[key]) {
      fields[key] = issue.message;
    }
  }
  const first = error.issues?.[0]?.message || "Please check the form and try again.";
  return { message: first, fields };
}
