import DashboardView from "@/components/DashboardView";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Dashboard",
  description: "Your EduQuest dashboard with quests, XP, coins, and recent adventures.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
