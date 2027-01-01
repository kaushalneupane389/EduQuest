import GamesHub from "@/components/GamesHub";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Choose Your Adventure",
  description: "Pick Science Forest or Math Kingdom and start your next learning quest.",
};

export default function GamesPage() {
  return <GamesHub />;
}
