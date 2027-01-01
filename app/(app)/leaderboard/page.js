import LeaderboardView from "@/components/LeaderboardView";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Leaderboard",
  description: "Celebrate top explorers, star teachers, and class progress on EduQuest.",
};

export default function LeaderboardPage() {
  return <LeaderboardView />;
}
