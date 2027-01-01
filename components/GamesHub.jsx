"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Gamepad2,
  LockKeyhole,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Target,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import { apiFetch } from "@/lib/client";

function GamesSkeleton() {
  return (
    <div className="stack-lg" aria-hidden="true">
      <div className="skeleton skeleton-adventure-head" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton skeleton-adventure-card" />
        <div className="skeleton skeleton-adventure-card" />
      </div>
    </div>
  );
}

export default function GamesHub() {
  const { user } = useAuth();
  const [games, setGames] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/api/games");
      setGames(data.games);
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
    if (user?.role === "student") load();
  }, [load, user?.role]);

  if (user?.role === "teacher") {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">🧑‍🏫</div>
        <h2>Games are where your students shine</h2>
        <p>
          Student accounts play the quests and earn stars. As a teacher, you can
          shape the questions behind every adventure.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/teacher/questions" className="btn btn-primary">
            Manage questions
          </Link>
          <Link href="/dashboard" className="btn btn-white">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (loading) return <GamesSkeleton />;

  if (error || !games) {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">🧭</div>
        <h2>We lost the map for a moment</h2>
        <p>{error || "We couldn't load the adventures right now."}</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          <RotateCcw size={18} /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <section className="adventure-hero">
        <div className="cloud cloud-one" aria-hidden="true" />
        <div className="cloud cloud-two" aria-hidden="true" />
        <div className="cloud cloud-three" aria-hidden="true" />
        <span className="adventure-float float-one" aria-hidden="true">✨</span>
        <span className="adventure-float float-two" aria-hidden="true">🧮</span>
        <span className="adventure-float float-three" aria-hidden="true">🌿</span>
        <div className="adventure-hero-inner">
          <span className="hero-kicker hero-kicker-dark">
            <Compass size={15} /> Choose Your Adventure!
          </span>
          <h1>Where will you explore today?</h1>
          <p>Pick a game to start your learning journey. Every quest is a new story!</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        {games.map((game, index) => (
          <article key={game.slug} className="eq-card adventure-card">
            <div className="adventure-media">
              <Image
                src={game.image}
                alt={`${game.title} world illustration`}
                fill
                loading="eager"
                fetchPriority={index === 0 ? "high" : "auto"}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="adventure-image"
              />
              <div className="adventure-media-shade" aria-hidden="true" />
              <span className="adventure-chip" style={{ backgroundColor: game.accent }}>
                {game.emoji} {game.theme === "forest" ? "Science Adventure" : "Math Adventure"}
              </span>
              <span className="adventure-star-chip">
                <Star size={15} fill="currentColor" /> {game.stars}/{game.totalStars} stars
              </span>
            </div>

            <div className="adventure-body">
              <div>
                <h2>{game.title}</h2>
                <p className="adventure-tagline">{game.tagline}</p>
                <p className="adventure-desc">{game.description}</p>
              </div>

              <div className="adventure-meta">
                <span>
                  <Target size={16} /> {game.totalStages} stages
                </span>
                <span>
                  <Star size={16} /> {game.completedCount} completed
                </span>
                <span>
                  <Sparkles size={16} /> {game.allCompleted ? "Mastered" : game.unlockedStage > 1 ? `${game.unlockedStage - 1} unlocked` : "Ready to start"}
                </span>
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
                className="btn btn-lg btn-block game-play-btn"
                style={{ background: game.gradient }}
              >
                <Play size={19} fill="currentColor" />
                {game.completedCount > 0 ? "Continue Adventure" : "Play Now"}
                <ArrowRight size={18} />
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="eq-card how-it-works">
        <div className="how-head">
          <span className="eyebrow">How quests work</span>
          <h2>Three simple steps to earn rewards</h2>
        </div>
        <div className="how-grid">
          <div className="how-step">
            <span className="how-icon how-icon-map" aria-hidden="true">
              <Compass size={24} />
            </span>
            <h3>1. Pick a stage</h3>
            <p>Start at stage one and unlock the next stop on the map as you go.</p>
          </div>
          <div className="how-step">
            <span className="how-icon how-icon-quiz" aria-hidden="true">
              <Gamepad2 size={24} />
            </span>
            <h3>2. Answer 4 questions</h3>
            <p>Take your time, beat the 30-second timer, and learn from every answer.</p>
          </div>
          <div className="how-step">
            <span className="how-icon how-icon-reward" aria-hidden="true">
              <Star size={24} />
            </span>
            <h3>3. Collect stars &amp; XP</h3>
            <p>Earn coins, XP, and badges. Get 2 or more correct to unlock the next stage.</p>
          </div>
        </div>
        <p className="how-note">
          <LockKeyhole size={15} />
          Locked stages open automatically when you pass the stage before them.
        </p>
      </section>
    </div>
  );
}
