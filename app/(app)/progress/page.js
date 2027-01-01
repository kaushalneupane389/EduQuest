import ProgressView from "@/components/ProgressView";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Progress Report",
  description: "Track accuracy, stars, badges, and recent quest activity.",
};

export default function ProgressPage() {
  return <ProgressView />;
}
