"use client";

import { useAuth } from "@/components/AppShell";
import ClassReport from "@/components/ClassReport";
import ProgressReport from "@/components/ProgressReport";

export default function ProgressView() {
  const { user } = useAuth();
  return user.role === "teacher" ? <ClassReport /> : <ProgressReport />;
}
