"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Gamepad2,
  RotateCcw,
  Search,
  Target,
  Users,
  BookOpenCheck,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { apiFetch } from "@/lib/client";
import { formatNumber, timeAgo } from "@/lib/games";

function ClassSkeleton() {
  return (
    <div className="stack-lg" aria-hidden="true">
      <div className="skeleton skeleton-title" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
      </div>
      <div className="skeleton skeleton-panel" />
    </div>
  );
}

function accuracyTone(accuracy) {
  if (accuracy >= 80) return "good";
  if (accuracy >= 50) return "mid";
  return "low";
}

export default function ClassReport() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await apiFetch("/api/teacher/reports");
      setData(payload);
    } catch (err) {
      if (err.status === 401) {
        window.location.href = "/";
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "teacher") load();
  }, [load, user?.role]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = query.trim().toLowerCase();
    if (!term) return data.students;
    return data.students.filter(
      (student) =>
        student.name.toLowerCase().includes(term) ||
        student.email.toLowerCase().includes(term) ||
        student.grade.toLowerCase().includes(term),
    );
  }, [data, query]);

  if (user?.role !== "teacher") {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">📊</div>
        <h2>Your personal progress report is waiting</h2>
        <p>This class report is for teachers. Open your own progress page instead.</p>
        <a href="/progress" className="btn btn-primary">
          Go to my progress
        </a>
      </div>
    );
  }

  if (loading) return <ClassSkeleton />;

  if (error || !data) {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">📋</div>
        <h2>We couldn&apos;t load the class report</h2>
        <p>{error || "Please try again in a moment."}</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          <RotateCcw size={18} /> Try again
        </button>
      </div>
    );
  }

  const { summary, students } = data;

  return (
    <div className="stack-lg">
      <header className="page-heading">
        <span className="eyebrow">
          <ClipboardList size={14} /> Teacher reports
        </span>
        <h1>Class Report</h1>
        <p>See how every explorer is progressing and who might need a high-five.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Class summary">
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-xp">
            <Users size={23} />
          </span>
          <div>
            <p className="stat-label">Students</p>
            <p className="stat-value">{formatNumber(summary.totalStudents)}</p>
            <p className="stat-sub">In your classes</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-level">
            <BookOpenCheck size={23} />
          </span>
          <div>
            <p className="stat-label">Questions</p>
            <p className="stat-value">{formatNumber(summary.totalQuestions)}</p>
            <p className="stat-sub">Ready to play</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-coins">
            <Gamepad2 size={23} />
          </span>
          <div>
            <p className="stat-label">Quests completed</p>
            <p className="stat-value">{formatNumber(summary.totalAttempts)}</p>
            <p className="stat-sub">Across all students</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-teacher">
            <Target size={23} />
          </span>
          <div>
            <p className="stat-label">Average accuracy</p>
            <p className="stat-value">{summary.avgAccuracy}%</p>
            <p className="stat-sub">All recorded answers</p>
          </div>
        </div>
      </section>

      <section className="eq-card lb-table-card">
        <div className="report-toolbar">
          <div>
            <h2 className="card-title">Student progress</h2>
            <p className="card-sub">
              {filtered.length} of {students.length} students shown
            </p>
          </div>
          <div className="field search-field">
            <Search size={17} className="field-icon" aria-hidden="true" />
            <input
              type="search"
              className="input has-icon"
              placeholder="Search name, email, or grade…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search students"
            />
          </div>
        </div>

        <div className="class-table-head">
          <span>Student</span>
          <span>Grade</span>
          <span>Level / XP</span>
          <span>Score</span>
          <span>Accuracy</span>
          <span>Last active</span>
        </div>

        {filtered.length ? (
          <ul className="class-rows">
            {filtered.map((student) => (
              <li key={student.id} className="class-row">
                <div className="lb-player">
                  <Avatar avatar={student.avatar} size="md" />
                  <div className="min-w-0">
                    <p className="lb-name">{student.name}</p>
                    <p className="lb-meta">{student.email}</p>
                  </div>
                </div>
                <span className="class-grade">{student.grade}</span>
                <div className="class-level">
                  <span className="lb-level">
                    Lv. {student.level}
                  </span>
                  <div className="progress-track progress-track-thin" aria-hidden="true">
                    <span style={{ width: `${student.xp % 500 ? Math.round(((student.xp % 500) / 500) * 100) : 0}%` }} />
                  </div>
                </div>
                <span className="lb-score">{formatNumber(student.totalScore)}</span>
                <span className={`accuracy-chip accuracy-${accuracyTone(student.accuracy)}`}>
                  {student.accuracy}%
                </span>
                <span className="class-active">{timeAgo(student.lastActiveAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-inline">
            <span aria-hidden="true">🔎</span>
            <p>No students match &ldquo;{query}&rdquo;. Try a different search.</p>
          </div>
        )}
      </section>
    </div>
  );
}
