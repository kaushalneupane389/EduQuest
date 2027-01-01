"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Coins,
  Gamepad2,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import { apiFetch } from "@/lib/client";
import { formatDate, formatNumber, getFirstName, timeAgo } from "@/lib/games";

function DashboardSkeleton() {
  return (
    <div className="stack-lg" aria-hidden="true">
      <div className="skeleton skeleton-banner" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="skeleton skeleton-game" />
        <div className="skeleton skeleton-game" />
      </div>
    </div>
  );
}

export default function StudentHome() {
  const { user, setUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await apiFetch("/api/dashboard");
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

  if (loading) return <DashboardSkeleton />;

  if (error || !data) {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">🗺️</div>
        <h2>Your dashboard took a wrong turn</h2>
        <p>{error || "We couldn't load your dashboard right now."}</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          <RotateCcw size={18} /> Try again
        </button>
      </div>
    );
  }

  const { nextQuest, games, recentActivity, badges } = data;
  const currentUser = data.user || user;
  const level = currentUser.level;
  const earnedBadges = badges.filter((badge) => badge.earned);
  const firstName = getFirstName(currentUser.name);

  return (
    <div className="stack-lg">
      <section className="home-banner">
        <div className="home-banner-orb orb-a" aria-hidden="true" />
        <div className="home-banner-orb orb-b" aria-hidden="true" />
        <div className="home-banner-copy">
          <span className="banner-kicker">
            <Sparkles size={15} /> Your next mission is ready
          </span>
          <h1>Keep Learning, {firstName}!</h1>
          <p>Complete more missions and earn rewards. Every answer makes you stronger.</p>
          {nextQuest ? (
            <Link href={`/play/${nextQuest.gameSlug}/${nextQuest.stage}`} className="btn btn-yellow banner-cta">
              <Play size={18} fill="currentColor" />
              {nextQuest.label}: {nextQuest.stageTitle}
            </Link>
          ) : null}
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="banner-trophy-card">
            <span className="banner-trophy">🏆</span>
            <span className="banner-spark spark-one">✨</span>
            <span className="banner-spark spark-two">⭐</span>
            <span className="banner-spark spark-three">🪙</span>
          </div>
          <div className="banner-ribbon">
            <Star size={15} fill="currentColor" />
            {earnedBadges.length} badges earned
          </div>
        </div>
      </section>

      <section className="home-stats" aria-label="Your progress at a glance">
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-level">
            <Star size={24} fill="currentColor" />
          </span>
          <div className="min-w-0">
            <p className="stat-label">Level</p>
            <p className="stat-value">{level.level}</p>
            <p className="stat-sub">Keep going, explorer!</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-xp">
            <Zap size={24} fill="currentColor" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="stat-label">Experience</p>
            <p className="stat-value stat-value-sm">
              {level.current} <span>/ {level.needed} XP</span>
            </p>
            <div className="progress-track progress-track-blue" aria-hidden="true">
              <span style={{ width: `${level.progress}%` }} />
            </div>
            <p className="stat-sub">{level.needed - level.current} XP to Level {level.level + 1}</p>
          </div>
        </div>
        <div className="eq-card stat-card">
          <span className="stat-icon stat-icon-coins">
            <Coins size={24} />
          </span>
          <div className="min-w-0">
            <p className="stat-label">Coins</p>
            <p className="stat-value">{formatNumber(currentUser.coins)}</p>
            <p className="stat-sub">Earned from correct answers</p>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">
          <div>
            <h2 className="section-title">Your Games</h2>
            <p className="section-sub">Pick a world and continue your adventure.</p>
          </div>
          <Link href="/games" className="section-link">
            All adventures <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {games.map((game, index) => {
            const buttonLabel = game.allCompleted
              ? "Review Quest"
              : game.completedCount > 0
                ? "Continue"
                : "Play Now";
            return (
              <article key={game.slug} className="eq-card game-card">
                <div className="game-card-media">
                  <Image
                    src={game.image}
                    alt={`${game.title} adventure world`}
                    fill
                    loading="eager"
                    fetchPriority={index === 0 ? "high" : "auto"}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="game-card-image"
                  />
                  <span className="game-card-tag" style={{ backgroundColor: game.accent }}>
                    {game.emoji} {game.theme === "forest" ? "Science" : "Math"}
                  </span>
                  <span className="game-card-stars">
                    <Star size={15} fill="currentColor" /> {game.stars}/{game.totalStars}
                  </span>
                </div>
                <div className="game-card-body">
                  <div>
                    <h3 className="game-card-title">{game.title}</h3>
                    <p className="game-card-text">{game.tagline}</p>
                  </div>
                  <div className="game-card-progress">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[var(--ink-soft)]">
                      <span>
                        {game.completedCount} of {game.totalStages} stages complete
                      </span>
                      <span>{game.progressPercent}%</span>
                    </div>
                    <div className="progress-track" aria-hidden="true">
                      <span
                        style={{
                          width: `${game.progressPercent}%`,
                          background: game.gradient,
                        }}
                      />
                    </div>
                  </div>
                  <Link
                    href={`/games/${game.slug}`}
                    className="btn btn-block game-play-btn"
                    style={{ background: game.gradient }}
                  >
                    <Play size={17} fill="currentColor" /> {buttonLabel}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        {nextQuest ? (
          <article className="eq-card next-quest-card">
            <div className="next-quest-media">
              <Image
                src={nextQuest.gameImage}
                alt={nextQuest.gameTitle}
                fill
                sizes="220px"
                className="object-cover"
              />
              <span className="next-quest-emoji" aria-hidden="true">
                {nextQuest.stageEmoji}
              </span>
            </div>
            <div className="next-quest-body">
              <span className="eyebrow">Pick up where you left off</span>
              <h3>{nextQuest.stageTitle}</h3>
              <p className="next-quest-world">
                {nextQuest.gameTitle} · Stage {nextQuest.stage}
              </p>
              <p className="next-quest-blurb">{nextQuest.stageBlurb}</p>
              <Link
                href={`/play/${nextQuest.gameSlug}/${nextQuest.stage}`}
                className="btn btn-primary"
              >
                <Play size={17} fill="currentColor" /> {nextQuest.label}
              </Link>
            </div>
          </article>
        ) : null}

        <article className="eq-card recent-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Recent Adventures</h3>
              <p className="card-sub">Your latest quest results</p>
            </div>
            <span className="card-head-icon" aria-hidden="true">
              <Gamepad2 size={20} />
            </span>
          </div>

          {recentActivity.length ? (
            <ul className="activity-list">
              {recentActivity.slice(0, 4).map((activity) => (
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
                  <div className="activity-side">
                    <span className="activity-xp">+{activity.xpEarned} XP</span>
                    <span className="activity-date">{formatDate(activity.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-inline">
              <span aria-hidden="true">🚀</span>
              <p>No adventures yet. Your first quest is only one click away!</p>
              <Link href="/games" className="btn btn-primary btn-sm">
                Choose an adventure
              </Link>
            </div>
          )}

          <div className="recent-footer">
            <div className="badge-mini-row">
              {earnedBadges.slice(0, 5).map((badge) => (
                <span
                  key={badge.id}
                  className="badge-mini"
                  style={{ backgroundColor: badge.color }}
                  title={badge.name}
                >
                  {badge.emoji}
                </span>
              ))}
              {earnedBadges.length === 0 ? (
                <span className="text-xs font-bold text-[var(--ink-soft)]">
                  Complete a quest to earn your first badge!
                </span>
              ) : (
                <span className="text-xs font-bold text-[var(--ink-soft)]">
                  {earnedBadges.length} of {badges.length} badges earned
                </span>
              )}
            </div>
            <Link href="/progress" className="section-link text-sm">
              View report <ArrowRight size={15} />
            </Link>
          </div>
        </article>
      </section>

      {nextQuest ? (
        <div className="home-quick-links">
          <Link href="/leaderboard" className="quick-link eq-card">
            <span className="quick-link-icon quick-link-trophy">
              <Trophy size={20} />
            </span>
            <span>
              <strong>Leaderboard</strong>
              <small>See how explorers are ranking today</small>
            </span>
            <ArrowRight size={18} />
          </Link>
          <Link href="/progress" className="quick-link eq-card">
            <span className="quick-link-icon quick-link-chart">
              <Sparkles size={20} />
            </span>
            <span>
              <strong>My Progress Report</strong>
              <small>Stars, accuracy, badges, and more</small>
            </span>
            <ArrowRight size={18} />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
