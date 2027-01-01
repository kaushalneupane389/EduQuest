"use client";

import { useAuth } from "@/components/AppShell";
import StudentHome from "@/components/StudentHome";
import TeacherHome from "@/components/TeacherHome";

export default function DashboardView() {
  const { user } = useAuth();
  return user.role === "teacher" ? <TeacherHome /> : <StudentHome />;
}
