"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardList,
  Gamepad2,
  PencilRuler,
  Plus,
  RotateCcw,
  Target,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { apiFetch } from "@/lib/client";
import { formatNumber, getFirstName } from "@/lib/games";

function TeacherSkeleton() {
  return (
    <div className="stack-lg" aria-hidden="true">
      <div className="skeleton skeleton-banner" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
    </div>
  );
}

export default function TeacherHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await apiFetch("/api/teacher/overview");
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
    load();
  }, [load]);

  if (loading) return <TeacherSkeleton />;

  if (error || !data) {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">📚</div>
        <h2>Your classroom is taking a little break</h2>
        <p>{error || "We couldn't load the teacher dashboard right now."}</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          <RotateCcw size={18} /> Try again
        </button>
      </div>
    );
  }

  const { stats, questionsByGame, recentQuestions, topStudents } = data;
  const firstName = getFirstName(data.user?.name || user.name);
  const totalQuestions = Math.max(1, stats.totalQuestions);

  return (
    <div className="stack-lg">
      <section className="home-banner teacher-banner">
        <div className="home-banner-orb orb-a" aria-hidden="true" />
        <div className="home-banner-orb orb-b" aria-hidden="true" />
        <div className="home-banner-copy">
          <span className="banner-kicker">
            <BookOpenCheck size={15} /> Teacher workspace
          </span>
          <h1>Welcome back, {firstName}!</h1>
          <p>
            You have {stats.totalQuestions} questions ready for {stats.totalStudents} young
            explorers. Add a fresh challenge and keep the adventures going.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/teacher/questions" className="btn btn-yellow">
              <Plus size={18} /> Add a question
            </Link>
            <Link href="/progress" className="btn btn-glass">
              <ClipboardList size={18} /> View class report
            </Link>
          </div>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="banner-trophy-card teacher-art-card">
            <span className="banner-trophy">🧑‍🏫</span>
            <span className="banner-spark spark-one">📖</span>
            <span className="banner-spark spark-two">✏️</span>
            <span className="banner-spark spark-three">💡</span>
          </div>
          <div className="banner-ribbon">
            <Users size={15} /> {stats.totalStudents} students learning
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Classroom statistics">
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-level">
            <PencilRuler size={23} />
          </span>
          <div>
            <p className="stat-label">Questions</p>
            <p className="stat-value">{formatNumber(stats.totalQuestions)}</p>
            <p className="stat-sub">Across both worlds</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-xp">
            <Users size={23} />
          </span>
          <div>
            <p className="stat-label">Students</p>
            <p className="stat-value">{formatNumber(stats.totalStudents)}</p>
            <p className="stat-sub">Active explorers</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-coins">
            <Gamepad2 size={23} />
          </span>
          <div>
            <p className="stat-label">Quests completed</p>
            <p className="stat-value">{formatNumber(stats.totalAttempts)}</p>
            <p className="stat-sub">Recorded stage runs</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-teacher">
            <Target size={23} />
          </span>
          <div>
            <p className="stat-label">Average accuracy</p>
            <p className="stat-value">{stats.avgAccuracy}%</p>
            <p className="stat-sub">Across all attempts</p>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <article className="eq-card recent-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Question Bank</h3>
              <p className="card-sub">How your questions are spread across the worlds</p>
            </div>
            <Link href="/teacher/questions" className="section-link text-sm">
              Manage <ArrowRight size={15} />
            </Link>
          </div>

          <div className="bank-summary">
            {questionsByGame.map((game) => (
              <div key={game.slug} className="bank-row">
                <span className="bank-emoji" style={{ backgroundColor: game.soft }} aria-hidden="true">
                  {game.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-extrabold text-[var(--ink)]">{game.title}</p>
                    <span className="text-sm font-extrabold text-[var(--ink-soft)]">
                      {game.count} questions
                    </span>
                  </div>
                  <div className="progress-track mt-2" aria-hidden="true">
                    <span
                      style={{
                        width: `${Math.round((game.count / totalQuestions) * 100)}%`,
                        background: game.accent,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="recent-questions">
            <p className="mini-heading">Recently added or updated</p>
            {recentQuestions.length ? (
              <ul className="question-mini-list">
                {recentQuestions.map((question) => (
                  <li key={question.id}>
                    <span className="mini-dot" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 font-bold text-[var(--ink)]">{question.prompt}</p>
                      <p className="text-xs font-bold text-[var(--ink-soft)]">
                        {question.gameSlug === "science-forest" ? "Science Forest" : "Math Kingdom"} ·
                        Stage {question.stage} · {question.topic}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--ink-soft)]">No questions yet. Add your first one!</p>
            )}
          </div>
        </article>

        <article className="eq-card recent-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Top Explorers</h3>
              <p className="card-sub">Students leading the way this week</p>
            </div>
            <span className="card-head-icon card-head-icon-gold" aria-hidden="true">
              <Trophy size={20} />
            </span>
          </div>

          <ul className="student-rank-list">
            {topStudents.map((student) => (
              <li key={student.id} className="student-rank-item">
                <span className={`rank-badge rank-${student.rank}`}>{student.rank}</span>
                <Avatar avatar={student.avatar} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 font-extrabold text-[var(--ink)]">{student.name}</p>
                  <p className="text-xs font-bold text-[var(--ink-soft)]">
                    {student.grade} · Lv. {student.level}
                  </p>
                </div>
                <span className="font-extrabold text-[var(--primary)]">
                  {formatNumber(student.score)}
                </span>
              </li>
            ))}
          </ul>

          <Link href="/leaderboard" className="btn btn-white btn-block mt-4">
            View full leaderboard <ArrowRight size={16} />
          </Link>
        </article>
      </section>
    </div>
  );
}
