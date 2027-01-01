import { connectDB } from "@/lib/mongodb";
import { Progress } from "@/lib/models";
import { apiHandler, requireStudent } from "@/lib/api";
import { summarizeAllGames } from "@/lib/progress";

export const GET = apiHandler(async () => {
  const user = await requireStudent();
  await connectDB();
  const progressDocs = await Progress.find({ userId: user.id }).lean();
  return Response.json({ games: summarizeAllGames(progressDocs) });
});
