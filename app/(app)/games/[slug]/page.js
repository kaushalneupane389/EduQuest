import StageMap from "@/components/StageMap";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Adventure Map",
  description: "Follow the stage trail, unlock new stops, and collect stars.",
};

export default function GameMapPage() {
  return <StageMap />;
}
