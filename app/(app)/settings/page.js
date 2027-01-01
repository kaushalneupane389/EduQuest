import SettingsView from "@/components/SettingsView";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Settings",
  description: "Update your EduQuest profile, password, and sound preferences.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
