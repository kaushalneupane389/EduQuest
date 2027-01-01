"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bell,
  ClipboardList,
  Coins,
  Gamepad2,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Play,
  Settings,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";

import AnswerOption from "@/components/ui/AnswerOption";
import Art from "@/components/ui/Art";
import BottomNav from "@/components/ui/BottomNav";
import EmptyState from "@/components/ui/EmptyState";
import GameButton from "@/components/ui/GameButton";
import Logo from "@/components/ui/Logo";
import MapNode from "@/components/ui/MapNode";
import Modal from "@/components/ui/Modal";
import ParchmentPanel from "@/components/ui/ParchmentPanel";
import Sidebar from "@/components/ui/Sidebar";
import StatCard from "@/components/ui/StatCard";
import StatPill from "@/components/ui/StatPill";
import WoodSign from "@/components/ui/WoodSign";
import WorldCard from "@/components/ui/WorldCard";
import { ART_ASSETS, ART_GROUPS, countPlaceholders } from "@/lib/art";

const COLORS = [
  { name: "Navy", token: "--navy-800", hex: "#191850" },
  { name: "Blue — action", token: "--blue-500", hex: "#2F7BF0" },
  { name: "Green — Science / Next", token: "--green-500", hex: "#1FA94A" },
  { name: "Purple — Math / banner", token: "--purple-600", hex: "#5B3FC4" },
  { name: "Gold — stars / coins", token: "--gold-500", hex: "#FFC83D" },
  { name: "Wood — signs", token: "--wood-500", hex: "#8A5229" },
  { name: "Parchment — quiz", token: "--parchment-200", hex: "#FBE8BB" },
  { name: "Page", token: "--page", hex: "#F3F5FD" },
  { name: "Ink soft", token: "--ink-soft", hex: "#4B4A75" },
  { name: "Line", token: "--line", hex: "#E2E6F4" },
  { name: "Danger", token: "--red-500", hex: "#E5484D" },
];

const SIDEBAR_ITEMS = [
  { href: "#dashboard", label: "Dashboard", icon: LayoutDashboard, active: true },
  { href: "#games", label: "Games", icon: Gamepad2 },
  { href: "#leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "#progress", label: "Progress", icon: ClipboardList },
  { href: "#settings", label: "Settings", icon: Settings },
];

const BOTTOM_ITEMS = [
  { href: "#home", label: "Home", icon: Home, active: true },
  { href: "#games", label: "Games", icon: Gamepad2 },
  { href: "#ranks", label: "Ranks", icon: Trophy },
  { href: "#progress", label: "Progress", icon: ClipboardList },
];

function Section({ title, hint, children }) {
  return (
    <section className="sg-section">
      <div className="sg-section-head">
        <h2>{title}</h2>
        {hint ? <p>{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function ratioClass(asset) {
  if (asset.width === asset.height) return "ui-art-ratio-1x1";
  if (asset.group === "card") return "ui-art-ratio-4x3";
  if (asset.group === "character") return "ui-art-ratio-3x4";
  if (asset.group === "brand") return "";
  return "ui-art-ratio-16x9";
}

export default function StyleguideView() {
  const [modalOpen, setModalOpen] = useState(false);
  const placeholders = countPlaceholders();

  return (
    <div className="sg-page">
      <div className="sg-wrap">
        <header className="sg-header">
          <div>
            <Logo href={null} size="md" />
            <h1>UI kit — Phase 1</h1>
            <p>
              Design tokens and shared components for the EduQuest redesign. Every
              illustration on this page is a clearly labelled placeholder until the
              generated art is dropped into <code>public/art/</code> — see{" "}
              <code>docs/ART_ASSETS.md</code> and <code>UI_GUIDE.md</code>.
            </p>
          </div>
          <span className="sg-note">
            <Sparkles size={16} aria-hidden="true" /> {placeholders} art assets awaiting
            generated art
          </span>
        </header>

        {/* ── Colors ─────────────────────────────────────────────────────── */}
        <Section title="Color tokens" hint="Checked against docs/design-reference.jpg — use the semantic tokens, never raw hex.">
          <div className="sg-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
            {COLORS.map((color) => (
              <div className="sg-swatch" key={color.token}>
                <span className="sg-swatch-chip" style={{ background: `var(${color.token})` }} />
                <strong>{color.name}</strong>
                <span>
                  {color.hex} · {color.token}
                </span>
              </div>
            ))}
          </div>
        </Section>

        {/* ── Type ───────────────────────────────────────────────────────── */}
        <Section title="Typography" hint="Fredoka for titles, buttons and numbers. Nunito for body text at 16px or more.">
          <div>
            <div className="sg-type-row">
              <span className="sg-sub">Hero · Fredoka</span>
              <span className="sg-type-sample-hero">Choose Your Adventure!</span>
            </div>
            <div className="sg-type-row">
              <span className="sg-sub">Display · Fredoka</span>
              <span className="sg-type-sample-display">Keep Learning, Alex!</span>
            </div>
            <div className="sg-type-row">
              <span className="sg-sub">Title · Fredoka 24</span>
              <span className="sg-type-sample-title">Your Games</span>
            </div>
            <div className="sg-type-row">
              <span className="sg-sub">Question · 22–30</span>
              <span className="sg-type-sample-question">Which part of a plant absorbs water?</span>
            </div>
            <div className="sg-type-row">
              <span className="sg-sub">Body · Nunito 16</span>
              <span className="sg-type-sample-body">
                Answer questions, beat the timer, and earn stars, XP and coins. Body text is
                never smaller than 16 pixels.
              </span>
            </div>
            <div className="sg-type-row">
              <span className="sg-sub">Caption · 14</span>
              <span className="sg-type-sample-caption">Stage 2 of 5 · Unlocks after Stage 1</span>
            </div>
          </div>
        </Section>

        {/* ── Buttons ────────────────────────────────────────────────────── */}
        <Section title="GameButton" hint="Darker bottom edge, presses down on tap, every size at least 48px tall.">
          <div className="sg-col">
            <span className="sg-sub">Variants</span>
            <div className="sg-row">
              <GameButton variant="primary" iconRight={<ArrowRight size={18} />}>
                Play now
              </GameButton>
              <GameButton variant="success" iconRight={<ArrowRight size={18} />}>
                Next
              </GameButton>
              <GameButton variant="purple" icon={<Play size={18} />}>
                Play
              </GameButton>
              <GameButton variant="gold" icon={<Star size={18} />}>
                Claim reward
              </GameButton>
              <GameButton variant="white">Stay and play</GameButton>
              <GameButton variant="navy">Save my progress</GameButton>
              <GameButton variant="danger">Leave quest</GameButton>
              <GameButton variant="ghost">Later</GameButton>
            </div>
          </div>
          <div className="sg-col">
            <span className="sg-sub">Sizes and shape</span>
            <div className="sg-row">
              <GameButton size="sm">Small · 48px</GameButton>
              <GameButton size="md">Medium · 48px</GameButton>
              <GameButton size="lg" variant="success" shape="pill">
                Large pill · 56px
              </GameButton>
              <GameButton size="xl" shape="pill" iconRight={<ArrowRight size={22} />}>
                Play now
              </GameButton>
              <GameButton disabled>Disabled</GameButton>
            </div>
          </div>
          <div className="sg-col">
            <span className="sg-sub">Full width (phone form action)</span>
            <div style={{ maxWidth: 360 }}>
              <GameButton full size="lg" variant="primary" iconRight={<ArrowRight size={20} />}>
                Start my adventure
              </GameButton>
            </div>
          </div>
          <p className="sg-touch-note">
            <span>Touch target ≥ 48px at every size</span>
            <span>One primary button per child screen</span>
            <span>Icons are decorative — the label says what happens</span>
          </p>
        </Section>

        {/* ── Pills ──────────────────────────────────────────────────────── */}
        <Section title="StatPill" hint="Compact counters for the top bar: level, coins, stars.">
          <div className="sg-row">
            <StatPill tone="blue" icon={<Star size={18} />} value="Lv. 3" />
            <StatPill tone="gold" icon={<Coins size={18} />} value="120" label="Coins" />
            <StatPill tone="green" icon={<Zap size={18} />} value="1250" label="XP" />
            <StatPill tone="purple" icon={<Trophy size={18} />} value="2" label="Badges" />
            <StatPill tone="white" icon={<Bell size={18} />} value="3" label="New" />
          </div>
          <div className="sg-row" style={{ padding: "1rem", borderRadius: 16, background: "var(--navy-800)" }}>
            <StatPill tone="navy" icon={<Star size={18} />} value="Lv. 3" />
            <StatPill tone="navy" icon={<Coins size={18} />} value="120" label="Coins" />
          </div>
        </Section>

        {/* ── Stat cards ─────────────────────────────────────────────────── */}
        <Section title="StatCard" hint="Dashboard numbers: Level, XP with progress, Coins.">
          <div className="sg-grid sg-grid-3">
            <StatCard icon={<Star size={24} />} label="Level" value="3" tone="blue" sub="Explorer" />
            <StatCard
              icon={<Zap size={24} />}
              label="XP"
              value="250 / 500"
              tone="green"
              progress={50}
              progressLabel="250 / 500 XP to Level 4"
            />
            <StatCard icon={<Coins size={24} />} label="Coins" value="120" tone="gold" sub="Spend on new avatars" />
          </div>
        </Section>

        {/* ── World cards ────────────────────────────────────────────────── */}
        <Section title="WorldCard" hint="Dashboard variant (image on top, white body) and adventure variant (art fills the card).">
          <span className="sg-sub">Dashboard variant</span>
          <div className="sg-grid sg-grid-2">
            <WorldCard
              art="cardScienceForest"
              title="Science Forest"
              blurb="Explore the world of science!"
              theme="forest"
              href="#science"
              ctaLabel="Play Now"
              progress={40}
              progressLabel="2 of 5 stages done"
            />
            <WorldCard
              art="cardMathKingdom"
              title="Math Kingdom"
              blurb="Solve math puzzles and unlock the kingdom!"
              theme="kingdom"
              href="#math"
              ctaLabel="Play Now"
              progress={0}
              progressLabel="0 of 5 stages done"
            />
          </div>
          <span className="sg-sub">Adventure variant (Choose Your Adventure)</span>
          <div className="sg-adventure-bg">
            <div className="sg-grid sg-grid-2">
              <WorldCard
                variant="adventure"
                art="cardScienceForest"
                title="Science Forest"
                blurb="Answer science questions and save the forest!"
                theme="forest"
                href="#science"
                ctaLabel="Play"
                stars={3}
                totalStars={15}
              />
              <WorldCard
                variant="adventure"
                art="cardMathKingdom"
                title="Math Kingdom"
                blurb="Solve math puzzles and unlock the kingdom!"
                theme="kingdom"
                href="#math"
                ctaLabel="Play"
                stars={2}
                totalStars={15}
              />
            </div>
          </div>
        </Section>

        {/* ── Signs ──────────────────────────────────────────────────────── */}
        <Section title="WoodSign" hint="Painted plank for screen titles; gold trophy plaque for the leaderboard.">
          <div className="sg-row" style={{ gap: "1.5rem 2rem", alignItems: "center" }}>
            <WoodSign title="Choose Your Adventure!" subtitle="Pick a game to start your learning journey!" />
            <WoodSign size="sm" title="Science Forest" subtitle="Question 1 of 4" />
            <WoodSign
              variant="trophy"
              title="Leaderboard"
              subtitle="Top explorers this week"
              icon={<Art name="trophy" fit="contain" className="sg-sign-trophy-icon" alt="" />}
            />
          </div>
        </Section>

        {/* ── Parchment + answers ────────────────────────────────────────── */}
        <Section title="ParchmentPanel + AnswerOption" hint="Quiz panel over the world background. Right and wrong always show a tick or cross.">
          <ParchmentPanel className="sg-question-demo">
            <div className="sg-question-top">
              <span className="sg-question-chip">
                <Gamepad2 size={16} aria-hidden="true" /> Question 1 / 4
              </span>
              <span className="sg-question-chip">
                <Zap size={16} aria-hidden="true" /> 00:25
              </span>
            </div>
            <p className="sg-question-text">Which part of a plant absorbs water?</p>
            <div className="sg-col" style={{ gap: "0.65rem" }}>
              <AnswerOption letter="A">Leaf</AnswerOption>
              <AnswerOption letter="B" state="right">
                Root
              </AnswerOption>
              <AnswerOption letter="C" state="dimmed">
                Flower
              </AnswerOption>
              <AnswerOption letter="D" state="dimmed">
                Stem
              </AnswerOption>
            </div>
            <div className="sg-question-foot">
              <span className="sg-reward">+10 XP · +5 coins</span>
              <GameButton variant="success" iconRight={<ArrowRight size={18} />}>
                Next
              </GameButton>
            </div>
          </ParchmentPanel>

          <span className="sg-sub">Answer states</span>
          <ParchmentPanel tone="paper" padding="sm">
            <div className="sg-col" style={{ gap: "0.65rem", maxWidth: 560 }}>
              <AnswerOption letter="A">Idle — waiting for a tap</AnswerOption>
              <AnswerOption letter="B" state="chosen">
                Chosen — picked, not marked yet
              </AnswerOption>
              <AnswerOption letter="C" state="right">
                Right — tick + gentle praise
              </AnswerOption>
              <AnswerOption letter="D" state="wrong">
                Wrong — cross + the right answer is shown
              </AnswerOption>
              <AnswerOption letter="A" state="dimmed">
                Dimmed — the other options once answered
              </AnswerOption>
            </div>
          </ParchmentPanel>
        </Section>

        {/* ── Map nodes ──────────────────────────────────────────────────── */}
        <Section title="MapNode" hint="Done (number, tick, stars) · current (pulsing ring, Play now) · locked (padlock + how to unlock).">
          <div className="sg-node-stage">
            <MapNode number={1} title="Stage 1 · Plant Power" status="done" stars={3} hint="Best: 3 stars" href="#stage-1" />
            <MapNode number={2} title="Stage 2 · Habitat Hop" status="done" stars={1} hint="Best: 1 star" href="#stage-2" />
            <MapNode number={3} title="Stage 3 · Matter Lab" status="current" href="#stage-3" />
            <MapNode
              number={4}
              title="Stage 4 · Weather Watch"
              status="locked"
              hint="Finish Stage 3 to open this one."
            />
            <MapNode
              number={5}
              title="Stage 5 · Body Quest"
              status="locked"
              size="lg"
              hint="Finish Stage 4 to open this one."
            />
          </div>
        </Section>

        {/* ── Navigation ─────────────────────────────────────────────────── */}
        <Section title="Sidebar + BottomNav" hint="Sidebar on desktop and tablet landscape; BottomNav replaces it under 1024px.">
          <div className="sg-frame">
            <div className="sg-frame-sidebar">
              <Sidebar
                items={SIDEBAR_ITEMS}
                header={<Logo href={null} size="sm" />}
                footer={
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: "rgba(255,255,255,.85)", fontWeight: 700 }}>
                    <LogOut size={18} aria-hidden="true" /> Log out
                  </div>
                }
              />
            </div>
            <div className="sg-frame-body">Page content sits here</div>
          </div>
          <div className="sg-row" style={{ alignItems: "flex-start", gap: "1.5rem" }}>
            <div className="sg-frame sg-frame-phone" style={{ minHeight: 0 }}>
              <BottomNav items={BOTTOM_ITEMS} static />
            </div>
            <div className="sg-frame sg-frame-phone" style={{ minHeight: 0 }}>
              <BottomNav
                items={[
                  { href: "#dash", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard, active: true },
                  { href: "#games", label: "Games", icon: Gamepad2 },
                  { href: "#ranks", label: "Leaderboard", shortLabel: "Ranks", icon: Trophy },
                  { href: "#questions", label: "Questions", icon: ClipboardList },
                  { href: "#settings", label: "Settings", icon: Settings },
                ]}
                static
              />
            </div>
          </div>
        </Section>

        {/* ── Modal ──────────────────────────────────────────────────────── */}
        <Section title="Modal" hint="Escape, backdrop click and the close button all dismiss it; focus stays inside.">
          <div className="sg-row">
            <GameButton variant="primary" onClick={() => setModalOpen(true)}>
              Open paper modal
            </GameButton>
          </div>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Leave this quest?"
            size="sm"
            icon={<Lock size={22} />}
            footer={
              <>
                <GameButton variant="danger" onClick={() => setModalOpen(false)}>
                  Leave quest
                </GameButton>
                <GameButton variant="primary" onClick={() => setModalOpen(false)}>
                  Stay and play
                </GameButton>
              </>
            }
          >
            <p>
              Your answers in this quest will not be saved. You can start it again any time
              from the adventure map.
            </p>
          </Modal>
        </Section>

        {/* ── Empty state ────────────────────────────────────────────────── */}
        <Section title="EmptyState" hint="A friendly message and one next step — never a dead end.">
          <div className="sg-grid sg-grid-2">
            <EmptyState
              art="owlGuide"
              title="No quests here yet"
              message="Pick an adventure to start your first quest. Your stars and badges will show up here."
              action={
                <GameButton variant="primary" iconRight={<ArrowRight size={18} />}>
                  Choose adventure
                </GameButton>
              }
            />
            <EmptyState
              icon={<Trophy size={40} />}
              tone="kingdom"
              title="No explorers on the board yet"
              message="Finish a quest to put your name on the leaderboard."
              action={<GameButton variant="purple">Play a quest</GameButton>}
            />
          </div>
        </Section>

        {/* ── Art status ─────────────────────────────────────────────────── */}
        <Section title="Art assets" hint="Labelled placeholders until the generated illustrations arrive. Do not crop art from the reference.">
          {Object.entries(ART_GROUPS).map(([group, groupLabel]) => {
            const assets = ART_ASSETS.filter((asset) => asset.group === group);
            if (!assets.length) return null;
            return (
              <div className="sg-col" key={group}>
                <span className="sg-sub">
                  {groupLabel} · {assets.length}
                </span>
                <div className="sg-art-grid">
                  {assets.map((asset) => (
                    <div className="sg-art-card" key={asset.key}>
                      <Art
                        name={asset.key}
                        fit="contain"
                        alt=""
                        className={ratioClass(asset)}
                        sizes="200px"
                      />
                      <span className="sg-art-card-name">{asset.title}</span>
                      <span className="sg-art-card-meta">
                        {asset.id}.webp · {asset.width}×{asset.height}
                      </span>
                      <span
                        className={`sg-status ${
                          asset.status === "ready" ? "sg-status-ready" : "sg-status-placeholder"
                        }`}
                      >
                        {asset.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </Section>
      </div>
    </div>
  );
}
