import QuestionManager from "@/components/QuestionManager";

// The page renders inside AppShell, which shows a loading screen until the
// session is ready, so there is no server-rendered content to validate here.
export const instant = false;

export const metadata = {
  title: "Manage Questions",
  description: "Add, edit, and organize questions for Science Forest and Math Kingdom.",
};

export default function TeacherQuestionsPage() {
  return <QuestionManager />;
}
