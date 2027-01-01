"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Crown,
  GraduationCap,
  Medal,
  RotateCcw,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { apiFetch } from "@/lib/client";
import { formatNumber } from "@/lib/games";

const SCOPES = [
  { id: "students", label: "Students", icon: Users },
  { id: "teachers", label: "Teachers", icon: GraduationCap },
  { id: "class", label: "Class", icon: Award },
];

function PodiumCard({ entry, place }) {
  if (!entry) {
    return <div className={`podium-card podium-empty podium-place-${place}`} aria-hidden="true" />;
  }
  return (
    <div className={`podium-card podium-place-${place} ${entry.isMe ? "is-me" : ""}`}>
      {place === 1 ? (
        <span className="podium-crown" aria-hidden="true">
          <Crown size={28} fill="currentColor" />
        </span>
      ) : (
        <span className="podium-medal" aria-hidden="true">
          <Medal size={22} />
        </span>
      )}
      <div className="podium-avatar-wrap">
        <Avatar avatar={entry.avatar} size={place === 1 ? "xl" : "lg"} />
        <span className="podium-rank">{entry.rank}</span>
      </div>
      <p className="podium-name">{entry.name}</p>
      <p className="podium-meta">
        {entry.role === "teacher" ? "Teacher" : entry.grade} · Lv. {entry.level}
      </p>
      <p className="podium-score">{formatNumber(entry.score)}</p>
      <p className="podium-score-label">{entry.role === "teacher" ? "Mentor points" : "Score"}</p>
      {entry.isMe ? <span className="you-chip">That&apos;s you!</span> : null}
    </div>
  );
}

export default function LeaderboardView() {
  const { user } = useAuth();
  const [scope, setScope] = useState("students");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (nextScope, showLoader = true) => {
    if (showLoader) setLoading(true);
    setError("");
    try {
      const payload = await apiFetch(`/api/leaderboard?scope=${nextScope}`);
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
    load(scope, true);
  }, [scope, load]);

  const topThree = data?.entries?.slice(0, 3) || [];
  const currentEntry = data?.currentUserEntry;
  const showCurrentStrip = currentEntry && currentEntry.rank > 3;

  return (
    <div className="stack-lg">
      <header className="page-heading">
        <span className="eyebrow">Hall of fame</span>
        <h1>Leaderboard</h1>
        <p>Celebrate progress, cheer for friends, and keep climbing together.</p>
      </header>

      <div className="lb-tabs" role="tablist" aria-label="Leaderboard groups">
        {SCOPES.map((item) => {
          const Icon = item.icon;
          const label =
            item.id === "class" && user.role === "teacher" ? "All Classes" : item.label;
          const active = scope === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`lb-tab ${active ? "active" : ""}`}
              onClick={() => setScope(item.id)}
            >
              <Icon size={17} /> {label}
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <div className="eq-card leaderboard-skeleton" aria-hidden="true">
          <div className="podium-skeleton">
            <div className="skeleton skeleton-podium" />
            <div className="skeleton skeleton-podium skeleton-podium-first" />
            <div className="skeleton skeleton-podium" />
          </div>
          <div className="skeleton skeleton-row" />
          <div className="skeleton skeleton-row" />
          <div className="skeleton skeleton-row" />
        </div>
      ) : error && !data ? (
        <div className="eq-card empty-state">
          <div className="empty-emoji" aria-hidden="true">🏆</div>
          <h2>The podium is being polished</h2>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={() => load(scope, true)}>
            <RotateCcw size={18} /> Try again
          </button>
        </div>
      ) : data ? (
        <>
          <section className="eq-card podium-card-wrap">
            <div className="podium-head">
              <div>
                <span className="eyebrow">
                  <Trophy size={14} /> {data.label}
                </span>
                <h2>{data.subtitle}</h2>
              </div>
              <span className="podium-count">
                {data.total} {data.total === 1 ? "explorer" : "explorers"}
              </span>
            </div>

            {topThree.length ? (
              <div className="podium-grid">
                <PodiumCard entry={topThree[1]} place={2} />
                <PodiumCard entry={topThree[0]} place={1} />
                <PodiumCard entry={topThree[2]} place={3} />
              </div>
            ) : (
              <div className="empty-inline">
                <span aria-hidden="true">🌱</span>
                <p>No one is on this board yet. Be the first!</p>
              </div>
            )}
          </section>

          {showCurrentStrip ? (
            <section className="your-rank eq-card">
              <div className="your-rank-left">
                <span className="your-rank-label">Your position</span>
                <Avatar avatar={currentEntry.avatar} size="md" />
                <div>
                  <p className="your-rank-name">{currentEntry.name}</p>
                  <p className="your-rank-meta">
                    {currentEntry.role === "teacher" ? "Teacher" : currentEntry.grade} · Lv.{" "}
                    {currentEntry.level}
                  </p>
                </div>
              </div>
              <div className="your-rank-right">
                <span className="your-rank-number">#{currentEntry.rank}</span>
                <span className="your-rank-score">
                  {formatNumber(currentEntry.score)} {data.scoreLabel.toLowerCase()}
                </span>
              </div>
            </section>
          ) : data?.isGuest ? (
            <section className="your-rank eq-card your-rank-guest">
              <div className="your-rank-left">
                <span className="your-rank-label">Guest</span>
                <div>
                  <p className="your-rank-name">Guests play for fun — the board is for saved accounts.</p>
                  <p className="your-rank-meta">
                    Tap <strong>Save my progress</strong> in the top bar to join the leaderboard.
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          <section className="eq-card lb-table-card">
            <div className="lb-table-head">
              <span>Rank</span>
              <span>Explorer</span>
              <span>Level</span>
              <span>{data.scoreLabel}</span>
            </div>

            {data.entries.length ? (
              <ul className={`lb-rows ${loading ? "is-refreshing" : ""}`}>
                {data.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className={`lb-row ${entry.isMe ? "is-me" : ""} ${entry.rank <= 3 ? "is-top" : ""}`}
                  >
                    <span className={`rank-badge rank-${entry.rank}`}>
                      {entry.rank <= 3 ? <Medal size={17} /> : null}
                      {entry.rank}
                    </span>
                    <div className="lb-player">
                      <Avatar avatar={entry.avatar} size="md" />
                      <div className="min-w-0">
                        <p className="lb-name">
                          {entry.name}
                          {entry.isMe ? <span className="you-chip you-chip-inline">You</span> : null}
                        </p>
                        <p className="lb-meta">
                          {entry.role === "teacher" ? "Teacher" : entry.grade}
                        </p>
                      </div>
                    </div>
                    <span className="lb-level">
                      <Star size={14} fill="currentColor" /> Lv. {entry.level}
                    </span>
                    <span className="lb-score">{formatNumber(entry.score)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-inline">
                <span aria-hidden="true">🪄</span>
                <p>Nothing here yet. Complete a quest to appear on the board!</p>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
