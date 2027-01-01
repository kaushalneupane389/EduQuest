import AuthView from "@/components/AuthView";

export const metadata = {
  title: "Learn by Adventure",
  description:
    "Log in or create a free EduQuest account to play science and math quests, earn stars, and track your progress.",
};

export default function HomePage() {
  return <AuthView />;
}
