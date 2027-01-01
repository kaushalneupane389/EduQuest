"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Coins,
  Compass,
  LockKeyhole,
  Play,
  RotateCcw,
  Star,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import { apiFetch } from "@/lib/client";
import { formatNumber } from "@/lib/games";

const NODE_POSITIONS = [
  { left: "9%", top: "68%" },
  { left: "30%", top: "46%" },
  { left: "51%", top: "56%" },
  { left: "72%", top: "36%" },
  { left: "90%", top: "54%" },
];

function Stars({ count, size = 14 }) {
  return (
    <span className="star-row" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((index) => (
        <Star
          key={index}
          size={size}
          fill={index <= count ? "currentColor" : "none"}
          className={index <= count ? "star-earned" : "star-empty"}
        />
      ))}
    </span>
  );
}

function MapSkeleton() {
  return (
    <div className="stack-lg" aria-hidden="true">
      <div className="skeleton skeleton-stage-hero" />
      <div className="skeleton skeleton-map" />
    </div>
  );
}

export default function StageMap() {
  const params = useParams();
  const router = useRouter();
  const { user, setUser, toast } = useAuth();
  const slug = params?.slug;
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(0);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError("");
    setErrorStatus(0);
    try {
      const data = await apiFetch(`/api/games/${slug}`);
      setGame(data.game);
      setUser(data.user);
    } catch (err) {
      setError(err.message);
      setErrorStatus(err.status || 0);
      if (err.status === 401) {
        window.location.href = "/";
      }
    } finally {
      setLoading(false);
    }
  }, [slug, setUser]);

  useEffect(() => {
    load();
  }, [load]);

  if (user?.role === "teacher") {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">🧑‍🏫</div>
        <h2>This map is for student explorers</h2>
        <p>Log in with a student account to play stages and collect stars.</p>
        <Link href="/dashboard" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (loading) return <MapSkeleton />;

  if (error || !game) {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">{errorStatus === 404 ? "🗺️" : "🧭"}</div>
        <h2>{errorStatus === 404 ? "This adventure map doesn't exist" : "The map fluttered away"}</h2>
        <p>{error || "We couldn't load this adventure right now."}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary" onClick={load}>
            <RotateCcw size={18} /> Try again
          </button>
          <Link href="/games" className="btn btn-white">
            Choose another adventure
          </Link>
        </div>
      </div>
    );
  }

  const startStage = (stage) => {
    if (!stage.unlocked) {
      toast(`Finish Stage ${stage.id - 1} first to unlock ${stage.title}.`, "info");
      return;
    }
    router.push(`/play/${game.slug}/${stage.id}`);
  };

  const nextStage = game.nextStage || game.stages[0];
  const continueLabel = game.nextStage
    ? `${game.completedCount > 0 ? "Continue" : "Start"} Stage ${game.nextStage.id}: ${game.nextStage.title}`
    : "Replay Stage 1";

  return (
    <div className="stack-lg" style={{ "--game-accent": game.accent, "--game-soft": game.soft }}>
      <section className="stage-hero">
        <Image
          src={game.image}
          alt={`${game.title} landscape`}
          fill
          priority
          sizes="100vw"
          className="stage-hero-image"
        />
        <div className="stage-hero-shade" aria-hidden="true" />
        <div className="stage-hero-top">
          <Link href="/games" className="glass-circle" aria-label="Back to adventures">
            <ArrowLeft size={20} />
          </Link>
          <div className="stage-hero-chips">
            <span className="glass-chip">
              <Star size={15} fill="currentColor" /> {game.stars}/{game.totalStars}
            </span>
            <span className="glass-chip">
              <Coins size={15} /> {formatNumber(user?.coins || 0)}
            </span>
          </div>
        </div>
        <div className="stage-hero-bottom">
          <div>
            <span className="stage-hero-kicker">{game.emoji} Adventure map</span>
            <h1>{game.title}</h1>
            <p>{game.tagline}</p>
          </div>
          <button
            type="button"
            className="btn btn-yellow btn-lg stage-hero-cta"
            onClick={() => startStage(nextStage)}
          >
            <Play size={18} fill="currentColor" /> {continueLabel}
          </button>
        </div>
      </section>

      <section className="eq-card stage-map-card">
        <div className="stage-map-heading">
          <div>
            <span className="eyebrow">Your trail</span>
            <h2>Follow the path to the castle</h2>
          </div>
          <p>
            <Compass size={16} /> Tap a glowing stage to play. Score {game.nextStage ? "2 or more" : "at least 2"} correct
            answers to unlock the next stop.
          </p>
        </div>

        <div className="stage-map-desktop">
          <Image
            src={game.image}
            alt=""
            fill
            sizes="(max-width: 1200px) 100vw, 1100px"
            className="stage-map-bg"
          />
          <div className="stage-map-overlay" aria-hidden="true" />
          <svg
            className="stage-path"
            viewBox="0 0 1000 520"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 90 354 C 170 290, 230 215, 300 239 S 430 325, 510 291 S 640 170, 720 187 S 840 270, 900 281"
              fill="none"
              stroke="rgba(255,255,255,0.92)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="2 20"
            />
          </svg>

          {game.stages.map((stage, index) => {
            const position = NODE_POSITIONS[index] || NODE_POSITIONS[NODE_POSITIONS.length - 1];
            return (
              <button
                key={stage.id}
                type="button"
                className={`stage-node stage-node-${stage.state}`}
                style={{ left: position.left, top: position.top }}
                onClick={() => startStage(stage)}
                disabled={!stage.unlocked}
                aria-label={`Stage ${stage.id}: ${stage.title}. ${
                  !stage.unlocked
                    ? "Locked"
                    : stage.completed
                      ? `Completed with ${stage.stars} stars. Play again`
                      : "Ready to play"
                }`}
              >
                <span className="stage-node-circle">
                  {stage.completed ? (
                    <Check size={30} strokeWidth={3} />
                  ) : stage.unlocked ? (
                    <span className="stage-node-number">{stage.id}</span>
                  ) : (
                    <LockKeyhole size={26} />
                  )}
                </span>
                <span className="stage-node-label">
                  <span className="stage-node-name">
                    Stage {stage.id} · {stage.title}
                  </span>
                  <Stars count={stage.stars} size={13} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="stage-trail">
          {game.stages.map((stage, index) => (
            <button
              key={stage.id}
              type="button"
              className={`trail-step trail-step-${stage.state}`}
              onClick={() => startStage(stage)}
              disabled={!stage.unlocked}
              aria-label={`Stage ${stage.id}: ${stage.title}`}
            >
              <span className="trail-connector" aria-hidden="true" />
              <span className="trail-node">
                {stage.completed ? (
                  <Check size={22} strokeWidth={3} />
                ) : stage.unlocked ? (
                  stage.id
                ) : (
                  <LockKeyhole size={19} />
                )}
              </span>
              <span className="trail-body">
                <span className="trail-top">
                  <span className="trail-title">
                    <span aria-hidden="true">{stage.emoji}</span> {stage.title}
                  </span>
                  <span className={`trail-status trail-status-${stage.state}`}>
                    {stage.completed ? "Completed" : stage.unlocked ? "Ready" : `Stage ${stage.id - 1} first`}
                  </span>
                </span>
                <span className="trail-blurb">{stage.blurb}</span>
                <span className="trail-bottom">
                  <Stars count={stage.stars} size={14} />
                  <span className="trail-action">
                    {stage.completed ? "Play again" : stage.unlocked ? "Start stage" : "Locked"}
                    {stage.unlocked ? <ArrowRight size={15} /> : <LockKeyhole size={14} />}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="stage-tips">
        <div className="eq-card stage-tip">
          <span className="stage-tip-emoji" aria-hidden="true">⭐</span>
          <div>
            <h3>Stars reward accuracy</h3>
            <p>3 stars for a perfect quest, 2 stars for 75% or more, and 1 star for passing.</p>
          </div>
        </div>
        <div className="eq-card stage-tip">
          <span className="stage-tip-emoji" aria-hidden="true">🪙</span>
          <div>
            <h3>Every correct answer counts</h3>
            <p>Earn 10 XP and 5 coins for each correct answer, plus a bonus for a perfect quest.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
