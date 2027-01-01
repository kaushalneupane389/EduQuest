import AuthView from "@/components/AuthView";

export const metadata = {
  title: "Create your account",
  description: "Create a free EduQuest account and start your learning adventure.",
};

export default function SignupPage() {
  return <AuthView initialMode="signup" />;
}
