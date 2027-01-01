"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarDays,
  Gamepad2,
  LockKeyhole,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { apiFetch } from "@/lib/client";
import { formatDate, formatNumber, timeAgo } from "@/lib/games";

function ProgressSkeleton() {
  return (
    <div className="stack-lg" aria-hidden="true">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-report-top" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="skeleton skeleton-game" />
        <div className="skeleton skeleton-game" />
      </div>
    </div>
  );
}

function AccuracyDonut({ accuracy }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.max(0, Math.min(100, accuracy || 0));
  const dash = (circumference * safe) / 100;

  return (
    <div className="donut-wrap" aria-label={`Overall accuracy ${safe}%`}>
      <svg viewBox="0 0 120 120" className="donut-svg" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="donutGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34c98a" />
            <stop offset="100%" stopColor="#16a36a" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#f0eefb" strokeWidth="14" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="url(#donutGradient)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform="rotate(-90 60 60)"
          className="donut-progress"
        />
      </svg>
      <div className="donut-center">
        <strong>{safe}%</strong>
        <span>Accuracy</span>
      </div>
    </div>
  );
}

export default function ProgressReport() {
  const { user, setUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await apiFetch("/api/progress");
      setData(payload);
      setUser(payload.user);
    } catch (err) {
      if (err.status === 401) {
        window.location.href = "/";
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <ProgressSkeleton />;

  if (error || !data) {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">📊</div>
        <h2>Your report is hiding for a moment</h2>
        <p>{error || "We couldn't load your progress report."}</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          <RotateCcw size={18} /> Try again
        </button>
      </div>
    );
  }

  const { user: reportUser, totals, performance, games, recentActivity, badges } = data;
  const level = reportUser.level;
  const accuracy = performance.accuracy;
  const accuracyMessage =
    performance.totalAnswers === 0
      ? "Finish a quest to see your accuracy grow here."
      : accuracy >= 80
        ? "Outstanding accuracy! Your careful thinking is paying off."
        : accuracy >= 50
          ? "Nice progress! Reviewing tricky answers makes you even stronger."
          : "Every quest is good practice. Keep going — you've got this!";

  return (
    <div className="stack-lg">
      <header className="page-heading">
        <span className="eyebrow">
          <Trophy size={14} /> Your journey so far
        </span>
        <h1>Progress Report</h1>
        <p>Look how far you&apos;ve come — and spot your next adventure.</p>
      </header>

      <section className="eq-card report-top">
        <div className="report-profile">
          <Avatar avatar={reportUser.avatar} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2>{reportUser.name}</h2>
              <span className="chip chip-level">
                <Star size={13} fill="currentColor" /> Level {level.level}
              </span>
            </div>
            <p className="report-profile-meta">
              {reportUser.grade} · Explorer since {formatDate(reportUser.createdAt)}
            </p>
            <div className="report-xp">
              <div className="flex items-center justify-between text-xs font-extrabold text-[var(--ink-soft)]">
                <span>{level.current} / {level.needed} XP</span>
                <span>{level.needed - level.current} XP to Level {level.level + 1}</span>
              </div>
              <div className="progress-track progress-track-blue" aria-hidden="true">
                <span style={{ width: `${level.progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="report-stats">
          <div className="report-stat">
            <span className="report-stat-icon report-stat-games">
              <Gamepad2 size={20} />
            </span>
            <strong>{formatNumber(totals.totalGames)}</strong>
            <span>Total Games</span>
          </div>
          <div className="report-stat">
            <span className="report-stat-icon report-stat-score">
              <Target size={20} />
            </span>
            <strong>{formatNumber(totals.totalScore)}</strong>
            <span>Total Score</span>
          </div>
          <div className="report-stat">
            <span className="report-stat-icon report-stat-badges">
              <Award size={20} />
            </span>
            <strong>
              {totals.badgesEarned}
              <small>/{totals.totalBadges}</small>
            </strong>
            <span>Badges</span>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="eq-card recent-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Performance Overview</h3>
              <p className="card-sub">How your answers are adding up</p>
            </div>
            <span className="card-head-icon card-head-icon-green" aria-hidden="true">
              <Target size={20} />
            </span>
          </div>

          <div className="performance-grid">
            <AccuracyDonut accuracy={accuracy} />
            <div className="performance-legend">
              <div className="legend-item">
                <span className="legend-dot legend-dot-correct" aria-hidden="true" />
                <div>
                  <strong>{formatNumber(performance.correctAnswers)}</strong>
                  <span>Correct Answers</span>
                </div>
              </div>
              <div className="legend-item">
                <span className="legend-dot legend-dot-wrong" aria-hidden="true" />
                <div>
                  <strong>{formatNumber(performance.incorrectAnswers)}</strong>
                  <span>Incorrect Answers</span>
                </div>
              </div>
              <div className="legend-item">
                <span className="legend-dot legend-dot-total" aria-hidden="true" />
                <div>
                  <strong>{formatNumber(performance.totalAnswers)}</strong>
                  <span>Questions Answered</span>
                </div>
              </div>
            </div>
          </div>

          <p className="performance-note">
            <Sparkles size={16} /> {accuracyMessage}
          </p>
        </article>

        <article className="eq-card recent-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Recent Activity</h3>
              <p className="card-sub">Your latest quests and rewards</p>
            </div>
            <span className="card-head-icon" aria-hidden="true">
              <CalendarDays size={20} />
            </span>
          </div>

          {recentActivity.length ? (
            <ul className="activity-list activity-list-tall">
              {recentActivity.slice(0, 5).map((activity) => (
                <li key={activity.id} className="activity-item">
                  <span
                    className="activity-emoji"
                    style={{
                      background: activity.gameSlug === "science-forest" ? "#e4f8ee" : "#ecebff",
                    }}
                    aria-hidden="true"
                  >
                    {activity.gameSlug === "science-forest" ? "🌿" : "🏰"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="activity-title">
                      {activity.stageTitle || `Stage ${activity.stage}`}
                    </p>
                    <p className="activity-meta">
                      {activity.gameTitle} · {activity.correctCount}/{activity.totalQuestions} correct ·{" "}
                      {timeAgo(activity.createdAt)}
                    </p>
                  </div>
                  <span className="activity-xp">+{activity.xpEarned} XP</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-inline">
              <span aria-hidden="true">🚀</span>
              <p>No activity yet. Start a quest and your wins will show up here!</p>
              <Link href="/games" className="btn btn-primary btn-sm">
                Explore games
              </Link>
            </div>
          )}
        </article>
      </section>

      <section>
        <div className="section-head">
          <div>
            <h2 className="section-title">Your Worlds</h2>
            <p className="section-sub">Progress inside each adventure</p>
          </div>
          <Link href="/games" className="section-link">
            Open adventures <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {games.map((game) => {
            const attempted = game.stages.filter((stage) => stage.attempts > 0);
            const worldAccuracy = attempted.length
              ? Math.round(
                  attempted.reduce((sum, stage) => sum + stage.bestAccuracy, 0) / attempted.length,
                )
              : 0;
            return (
              <article key={game.slug} className="eq-card world-report-card">
                <div className="world-report-media">
                  <Image
                    src={game.image}
                    alt={game.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 40vw"
                    className="object-cover"
                  />
                  <span className="world-report-emoji" aria-hidden="true">{game.emoji}</span>
                </div>
                <div className="world-report-body">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3>{game.title}</h3>
                      <p>{game.tagline}</p>
                    </div>
                    <span className="chip" style={{ backgroundColor: game.soft, color: game.accentDark }}>
                      {game.completedCount}/{game.totalStages} stages
                    </span>
                  </div>

                  <div className="world-report-stats">
                    <div>
                      <strong>{game.stars}<small>/{game.totalStars}</small></strong>
                      <span>Stars</span>
                    </div>
                    <div>
                      <strong>{worldAccuracy}%</strong>
                      <span>Accuracy</span>
                    </div>
                    <div>
                      <strong>{game.totalAttempts}</strong>
                      <span>Quests played</span>
                    </div>
                  </div>

                  <div className="game-card-progress">
                    <div className="progress-track" aria-hidden="true">
                      <span style={{ width: `${game.progressPercent}%`, background: game.gradient }} />
                    </div>
                  </div>

                  <Link href={`/games/${game.slug}`} className="btn btn-white btn-block">
                    {game.allCompleted ? "Review stages" : game.completedCount > 0 ? "Continue adventure" : "Start adventure"}
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="eq-card badge-shelf">
        <div className="card-head">
          <div>
            <h3 className="card-title">Badge Collection</h3>
            <p className="card-sub">
              {totals.badgesEarned} of {totals.totalBadges} unlocked — collect them all!
            </p>
          </div>
          <span className="card-head-icon card-head-icon-gold" aria-hidden="true">
            <Award size={20} />
          </span>
        </div>

        <div className="badge-grid">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`badge-card ${badge.earned ? "earned" : "locked"}`}
              style={badge.earned ? { backgroundColor: badge.color } : undefined}
            >
              <span className="badge-emoji" aria-hidden="true">
                {badge.earned ? badge.emoji : <LockKeyhole size={26} />}
              </span>
              <div className="min-w-0">
                <p className="badge-name">{badge.name}</p>
                <p className="badge-desc">{badge.description}</p>
                <p className="badge-date">
                  {badge.earned ? `Earned ${formatDate(badge.earnedAt)}` : "Locked"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
