import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import { apiHandler, requireUser } from "@/lib/api";
import { getAvatar, getLevelInfo } from "@/lib/games";

function toEntry(user, rank, currentUserId) {
  const level = getLevelInfo(user.xp || 0);
  const avatar = getAvatar(user.avatar);
  return {
    rank,
    id: String(user._id),
    name: user.name,
    avatar: user.avatar || "fox",
    avatarEmoji: avatar.emoji,
    avatarColor: avatar.color,
    level: level.level,
    xp: Number(user.xp) || 0,
    score: Number(user.totalScore) || 0,
    grade: user.grade || "",
    role: user.role,
    isMe: String(user._id) === String(currentUserId),
  };
}

export const GET = apiHandler(async (request) => {
  const user = await requireUser();
  await connectDB();

  const scopeParam = new URL(request.url).searchParams.get("scope") || "students";
  const scope = ["students", "teachers", "class"].includes(scopeParam)
    ? scopeParam
    : "students";

  let filter;
  let sort;
  let label;
  let subtitle;

  if (scope === "teachers") {
    filter = { role: "teacher", isGuest: { $ne: true } };
    sort = { xp: -1, totalScore: -1, name: 1 };
    label = "Star Teachers";
    subtitle = "Mentors ranked by the points they earn guiding young explorers.";
  } else if (scope === "class") {
    filter =
      user.role === "student"
        ? { role: "student", grade: user.grade, isGuest: { $ne: true } }
        : { role: "student", isGuest: { $ne: true } };
    sort = { totalScore: -1, xp: -1, name: 1 };
    label = user.role === "student" ? `${user.grade} Class` : "All Classes";
    subtitle =
      user.role === "student"
        ? "See how your classmates are doing — then cheer each other on!"
        : "Every student across your classes, ranked by quest score.";
  } else {
    // Guests earn stars and XP like everyone else, but only real accounts
    // appear on the public leaderboard.
    filter = { role: "student", isGuest: { $ne: true } };
    sort = { totalScore: -1, xp: -1, name: 1 };
    label = "Top Explorers";
    subtitle = "Every quest you finish helps you climb the leaderboard.";
  }

  const [docs, total] = await Promise.all([
    User.find(filter).sort(sort).limit(50).lean(),
    User.countDocuments(filter),
  ]);

  const entries = docs.map((doc, index) => toEntry(doc, index + 1, user.id));
  let currentUserEntry = entries.find((entry) => entry.isMe) || null;

  const eligibleForCurrentUser =
    !user.isGuest &&
    ((scope === "teachers" && user.role === "teacher") ||
      (scope === "students" && user.role === "student") ||
      (scope === "class" && user.role === "student"));

  if (!currentUserEntry && eligibleForCurrentUser) {
    const aheadFilter =
      scope === "teachers"
        ? {
            ...filter,
            $or: [
              { xp: { $gt: user.xp } },
              { xp: user.xp, totalScore: { $gt: user.totalScore } },
              { xp: user.xp, totalScore: user.totalScore, name: { $lt: user.name } },
            ],
          }
        : {
            ...filter,
            $or: [
              { totalScore: { $gt: user.totalScore } },
              { totalScore: user.totalScore, xp: { $gt: user.xp } },
              { totalScore: user.totalScore, xp: user.xp, name: { $lt: user.name } },
            ],
          };
    const ahead = await User.countDocuments(aheadFilter);
    currentUserEntry = toEntry(
      {
        _id: user.id,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
        grade: user.grade,
        xp: user.xp,
        totalScore: user.totalScore,
      },
      ahead + 1,
      user.id,
    );
  }

  return Response.json({
    scope,
    label,
    subtitle,
    entries,
    currentUserEntry,
    isGuest: Boolean(user.isGuest),
    total,
    scoreLabel: scope === "teachers" ? "Mentor points" : "Score",
  });
});
