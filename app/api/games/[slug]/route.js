import { connectDB } from "@/lib/mongodb";
import { Progress } from "@/lib/models";
import { ApiError, apiHandler, requireStudent } from "@/lib/api";
import { getGame } from "@/lib/games";
import { summarizeGame } from "@/lib/progress";

export const GET = apiHandler(async (_request, { params }) => {
  const user = await requireStudent();
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) throw new ApiError("That adventure could not be found.", 404);

  await connectDB();
  const progressDoc = await Progress.findOne({
    userId: user.id,
    gameSlug: slug,
  }).lean();

  return Response.json({
    game: summarizeGame(game, progressDoc),
    user,
  });
});
