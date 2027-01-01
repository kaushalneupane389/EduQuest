"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  ListChecks,
  LoaderCircle,
  Map,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import LoadingScreen from "@/components/LoadingScreen";
import Modal from "@/components/Modal";
import SaveProgressModal from "@/components/SaveProgressModal";
import { apiFetch } from "@/lib/client";
import { getBadge, getDifficulty } from "@/lib/games";
import { isSoundEnabled, playSound, setSoundEnabled } from "@/lib/sound";

const GUEST_PROMPT_KEY = "eduquest_guest_prompt_seen";

const CONFETTI_COLORS = ["#ffc83d", "#ff6b6b", "#3b6cff", "#20b56b", "#7a52f4", "#ff9f43"];
const CONFETTI_PIECES = Array.from({ length: 26 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  delay: `${(index % 9) * 0.18}s`,
  duration: `${2.6 + (index % 5) * 0.35}s`,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  rotate: `${(index * 47) % 180}deg`,
  width: index % 3 === 0 ? 10 : 8,
  height: index % 2 === 0 ? 16 : 10,
  round: index % 4 === 0,
}));

function formatTime(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function QuizPlayer() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;
  const stageParam = params?.stage;
  const stage = Number(stageParam);

  const [phase, setPhase] = useState("loading");
  const [loadError, setLoadError] = useState({ message: "", status: 0 });
  const [session, setSession] = useState(null);
  const [runId, setRunId] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [timeLeft, setTimeLeft] = useState(30);
  const [runXp, setRunXp] = useState(0);
  const [runCoins, setRunCoins] = useState(0);
  const [result, setResult] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState("");
  const [showLeave, setShowLeave] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [saveOpen, setSaveOpen] = useState(false);
  const [savedGuest, setSavedGuest] = useState(null);
  const [guestPromptDismissed, setGuestPromptDismissed] = useState(false);

  // Guests are offered "Save my progress" once, after their first finished quest.
  useEffect(() => {
    if (phase !== "result") return;
    try {
      if (window.localStorage.getItem(GUEST_PROMPT_KEY) === "1") {
        setGuestPromptDismissed(true);
      }
    } catch {
      // Storage unavailable: the prompt simply shows for the first quest.
    }
  }, [phase]);

  const dismissGuestPrompt = () => {
    setGuestPromptDismissed(true);
    try {
      window.localStorage.setItem(GUEST_PROMPT_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  };

  const startedKeyRef = useRef("");
  const submittedRef = useRef(false);
  const advancingRef = useRef(false);
  const startTimeRef = useRef(0);

  const begin = useCallback(async () => {
    setPhase("loading");
    setLoadError({ message: "", status: 0 });
    setSession(null);
    setResult(null);
    setFeedback(null);
    setSelectedIndex(null);
    setSubmitError("");
    setFinishError("");
    setRunXp(0);
    setRunCoins(0);
    submittedRef.current = false;
    advancingRef.current = false;

    try {
      const data = await apiFetch(`/api/games/${slug}/start`, {
        method: "POST",
        body: { stage },
      });
      setSession(data);
      setRunId(data.runId);
      setCurrentIndex(0);
      setTimeLeft(data.timePerQuestion);
      startTimeRef.current = Date.now();
      setPhase("playing");
    } catch (error) {
      if (error.status === 401) {
        router.replace("/");
        return;
      }
      setLoadError({ message: error.message, status: error.status || 0 });
      setPhase("error");
    }
  }, [slug, stage, router]);

  useEffect(() => {
    const key = `${slug}:${stage}`;
    if (startedKeyRef.current === key) return;
    startedKeyRef.current = key;
    begin();
  }, [slug, stage, begin]);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const onChange = (event) => setSoundOn(Boolean(event.detail));
    window.addEventListener("eduquest:sound", onChange);
    return () => window.removeEventListener("eduquest:sound", onChange);
  }, []);

  const currentQuestion = session?.questions?.[currentIndex] || null;
  const totalQuestions = session?.questions?.length || 0;
  const isLastQuestion = currentIndex >= totalQuestions - 1;

  const handleAnswer = useCallback(
    async (index) => {
      if (phase !== "playing" || !session || !runId) return;
      if (submittedRef.current || feedback) return;
      if (!session.questions[currentIndex]) return;

      submittedRef.current = true;
      setSubmitting(true);
      setSubmitError("");
      setSelectedIndex(index);

      try {
        const data = await apiFetch(`/api/games/${slug}/answer`, {
          method: "POST",
          body: {
            runId,
            questionId: session.questions[currentIndex].id,
            selectedIndex: index,
          },
        });
        setFeedback(data);
        setRunXp((value) => value + (data.xp || 0));
        setRunCoins((value) => value + (data.coins || 0));
        playSound(data.correct ? "correct" : "wrong");
      } catch (error) {
        if (error.status === 401) {
          router.replace("/");
          return;
        }
        if ([404, 409, 410].includes(error.status)) {
          setLoadError({ message: error.message, status: error.status });
          setPhase("error");
          return;
        }
        submittedRef.current = false;
        setSelectedIndex(null);
        setSubmitError(error.message || "We couldn't send your answer. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
    [phase, session, runId, feedback, currentIndex, slug, router],
  );

  useEffect(() => {
    if (phase !== "playing" || feedback || submitting) return undefined;
    if (timeLeft <= 0) {
      handleAnswer(-1);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, feedback, submitting, timeLeft, handleAnswer]);

  const finishQuest = useCallback(async () => {
    setFinishing(true);
    setFinishError("");
    try {
      const data = await apiFetch(`/api/games/${slug}/complete`, {
        method: "POST",
        body: {
          runId,
          durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
        },
      });
      setResult(data);
      setPhase("result");
      playSound(data.passed ? "win" : "click");
    } catch (error) {
      if (error.status === 401) {
        router.replace("/");
        return;
      }
      advancingRef.current = false;
      setFinishError(error.message || "We couldn't score your quest. Please try again.");
    } finally {
      setFinishing(false);
    }
  }, [slug, runId, router]);

  const handleNext = async () => {
    if (advancingRef.current || finishing || !session) return;
    advancingRef.current = true;

    if (!isLastQuestion) {
      try {
        await apiFetch(`/api/games/${slug}/next`, {
          method: "POST",
          body: { runId, questionId: session.questions[currentIndex + 1].id },
        });
        setCurrentIndex((value) => value + 1);
        setSelectedIndex(null);
        setFeedback(null);
        setSubmitError("");
        setTimeLeft(session.timePerQuestion);
        submittedRef.current = false;
        playSound("click");
      } catch (error) {
        if (error.status === 401) {
          router.replace("/");
          return;
        }
        if ([404, 409, 410].includes(error.status)) {
          setLoadError({ message: error.message, status: error.status });
          setPhase("error");
          return;
        }
        setSubmitError(error.message || "We couldn't open the next question. Please try again.");
      } finally {
        advancingRef.current = false;
      }
      return;
    }

    finishQuest();
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playSound("click");
  };

  const handleBack = () => {
    if (phase === "playing") {
      setShowLeave(true);
      return;
    }
    router.push(`/games/${slug}`);
  };

  const leaveQuest = () => {
    setShowLeave(false);
    router.push(`/games/${slug}`);
  };

  if (phase === "loading") {
    return (
      <LoadingScreen
        message={
          slug === "math-kingdom"
            ? "Lowering the drawbridge…"
            : "Stepping into the forest…"
        }
      />
    );
  }

  if (phase === "error") {
    const isLocked = loadError.status === 403;
    return (
      <div className="quiz-screen quiz-screen-plain">
        <div className="eq-card empty-state quiz-error-card">
          <div className="empty-emoji" aria-hidden="true">
            {isLocked ? "🔒" : loadError.status === 404 ? "🗺️" : "🧭"}
          </div>
          <h1>{isLocked ? "This stage is still locked" : "This quest couldn't start"}</h1>
          <p>{loadError.message || "Something went wrong while opening this quest."}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {!isLocked && loadError.status !== 404 ? (
              <button type="button" className="btn btn-primary" onClick={begin}>
                <RotateCcw size={18} /> Try again
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-white"
              onClick={() => router.push(`/games/${slug}`)}
            >
              <ArrowLeft size={18} /> Back to map
            </button>
            <button
              type="button"
              className="btn btn-white"
              onClick={() => router.push("/games")}
            >
              Choose an adventure
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "result" && result) {
    const game = session?.game;
    const showGuestPrompt = Boolean(
      result.user?.isGuest && result.isFirstQuest && !guestPromptDismissed && !savedGuest,
    );
    return (
      <div className="result-screen">
        {game ? (
          <Image
            src={game.image}
            alt=""
            fill
            preload
            sizes="100vw"
            className="result-bg"
          />
        ) : null}
        <div className="result-shade" aria-hidden="true" />
        <div className="confetti-layer" aria-hidden="true">
          {result.passed
            ? CONFETTI_PIECES.map((piece, index) => (
                <span
                  key={index}
                  className="confetti-piece"
                  style={{
                    left: piece.left,
                    width: `${piece.width}px`,
                    height: `${piece.height}px`,
                    backgroundColor: piece.color,
                    borderRadius: piece.round ? "50%" : "3px",
                    animationDelay: piece.delay,
                    animationDuration: piece.duration,
                    transform: `rotate(${piece.rotate})`,
                  }}
                />
              ))
            : null}
        </div>

        <div className="result-card eq-card">
          <div className={`result-medal ${result.passed ? "passed" : "try"}`} aria-hidden="true">
            {result.perfect ? "🏆" : result.passed ? "🎉" : "💪"}
          </div>
          <span className="result-kicker">
            {result.perfect ? "Perfect quest!" : result.passed ? "Stage cleared!" : "Good effort!"}
          </span>
          <h1>{result.passed ? "Quest Complete!" : "Almost There!"}</h1>
          <p className="result-sub">
            {result.gameTitle} · Stage {result.stage}: {result.stageTitle}
          </p>

          <div className="result-stars" aria-label={`${result.stars} of 3 stars earned`}>
            {[1, 2, 3].map((value) => (
              <Star
                key={value}
                size={48}
                strokeWidth={1.8}
                fill={value <= result.stars ? "currentColor" : "none"}
                className={`result-star ${value <= result.stars ? "earned" : "empty"}`}
                style={{ animationDelay: `${value * 0.14}s` }}
              />
            ))}
          </div>

          <div className="result-score-row">
            <div>
              <strong>
                {result.correctCount}/{result.totalQuestions}
              </strong>
              <span>Correct</span>
            </div>
            <div>
              <strong>{result.accuracy}%</strong>
              <span>Accuracy</span>
            </div>
            <div>
              <strong className="text-[var(--primary)]">+{result.xpEarned}</strong>
              <span>XP earned</span>
            </div>
            <div>
              <strong className="text-[#d98a0b]">+{result.coinsEarned}</strong>
              <span>Coins earned</span>
            </div>
          </div>

          {result.newBadges?.length ? (
            <div className="result-badges">
              <p className="result-badges-title">
                <Sparkles size={16} /> New badge{result.newBadges.length > 1 ? "s" : ""} unlocked!
              </p>
              <div className="result-badge-list">
                {result.newBadges.map((badge) => {
                  const info = getBadge(badge.id);
                  if (!info) return null;
                  return (
                    <span
                      key={badge.id}
                      className="result-badge"
                      style={{ backgroundColor: info.color }}
                    >
                      <span className="result-badge-emoji" aria-hidden="true">
                        {info.emoji}
                      </span>
                      <span>
                        <strong>{info.name}</strong>
                        <small>{info.description}</small>
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}

          <p className={`result-message ${result.passed ? "good" : "try"}`}>
            {result.passed
              ? result.newlyUnlocked
                ? `Stage ${result.nextStage} (${result.nextStageTitle}) is now unlocked!`
                : result.perfect
                  ? "Flawless! You earned a perfect-score XP bonus."
                  : "Wonderful work! Keep the streak going."
              : `You need ${result.passMark} correct answers to unlock the next stage. Give it another go — you can do it!`}
          </p>

          {showGuestPrompt ? (
            <div className="guest-save-prompt">
              <div className="guest-save-prompt-copy">
                <strong>Keep your stars!</strong>
                <p>
                  Save your progress with a free account so your XP, coins and badges are
                  always here when you come back.
                </p>
              </div>
              <div className="guest-save-prompt-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSaveOpen(true)}
                >
                  <Save size={18} /> Save my progress
                </button>
                <button type="button" className="btn btn-white" onClick={dismissGuestPrompt}>
                  Later
                </button>
              </div>
            </div>
          ) : null}

          {savedGuest ? (
            <p className="guest-save-done" role="status">
              <CheckCircle2 size={18} /> Progress saved! Log in any time as {savedGuest.email}.
            </p>
          ) : null}

          {finishError ? (
            <div className="form-alert" role="alert">
              <span aria-hidden="true">⚠️</span>
              <span>{finishError}</span>
            </div>
          ) : null}

          <div className="result-actions">
            {result.passed && result.nextStage ? (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => router.push(`/play/${slug}/${result.nextStage}`)}
              >
                Next Stage <ArrowRight size={18} />
              </button>
            ) : null}
            {!result.passed ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={begin}>
                <RotateCcw size={18} /> Try Again
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-white btn-lg"
              onClick={() => router.push(`/games/${slug}`)}
            >
              <Map size={18} /> Back to Map
            </button>
            {result.passed ? (
              <button type="button" className="btn btn-white btn-lg" onClick={begin}>
                <RotateCcw size={18} /> Play Again
              </button>
            ) : null}
          </div>
        </div>

        {result.user?.isGuest && !savedGuest ? (
          <SaveProgressModal
            open={saveOpen}
            onClose={() => setSaveOpen(false)}
            guest={result.user}
            onSaved={(savedUser) => {
              setSaveOpen(false);
              setSavedGuest(savedUser);
              setGuestPromptDismissed(true);
              try {
                window.localStorage.setItem(GUEST_PROMPT_KEY, "1");
              } catch {
                // Ignore storage errors.
              }
            }}
          />
        ) : null}
      </div>
    );
  }

  if (!session || !currentQuestion) {
    return (
      <LoadingScreen message="Setting up your quest…" />
    );
  }

  const game = session.game;
  const stageMeta = session.stage;
  const difficulty = getDifficulty(currentQuestion.difficulty);
  const timerTone = timeLeft <= 5 ? "danger" : timeLeft <= 10 ? "warn" : "calm";

  return (
    <div className="quiz-screen">
      <Image
        src={game.image}
        alt=""
        fill
        preload
        sizes="100vw"
        className="quiz-bg"
      />
      <div className="quiz-bg-shade" aria-hidden="true" />

      <header className="quiz-topbar">
        <button type="button" className="glass-circle" onClick={handleBack} aria-label="Leave quest and go back">
          <ArrowLeft size={20} />
        </button>
        <div className="quiz-top-center">
          <span className="quiz-top-emoji" aria-hidden="true">
            {game.emoji}
          </span>
          <div className="min-w-0">
            <p className="quiz-top-title">{game.title}</p>
            <p className="quiz-top-sub">
              Stage {stageMeta.id} · {stageMeta.title}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="glass-circle"
          onClick={toggleSound}
          aria-label={soundOn ? "Turn sound effects off" : "Turn sound effects on"}
        >
          {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </header>

      <div className="quiz-hud">
        <span className="hud-pill">
          <ListChecks size={16} /> Question {currentIndex + 1} / {totalQuestions}
        </span>
        <div className="hud-dots" aria-hidden="true">
          {session.questions.map((question, index) => (
            <span
              key={question.id}
              className={
                index < currentIndex || (index === currentIndex && feedback)
                  ? "done"
                  : index === currentIndex
                    ? "active"
                    : ""
              }
            />
          ))}
        </div>
        <span className={`hud-pill hud-timer hud-timer-${timerTone}`}>
          <Clock size={16} /> {formatTime(timeLeft)}
        </span>
      </div>

      <main className="quiz-main">
        <div className="quiz-card" style={{ "--quiz-accent": game.accent }}>
          <div className="quiz-card-top">
            <span className="quiz-topic">
              <span aria-hidden="true">{stageMeta.emoji}</span> {currentQuestion.topic}
            </span>
            <span
              className="quiz-difficulty"
              style={{ color: difficulty.color, backgroundColor: `${difficulty.color}18` }}
            >
              {difficulty.label}
            </span>
          </div>

          <h1 className="quiz-question">{currentQuestion.prompt}</h1>

          <div className="quiz-options" role="group" aria-label="Answer choices">
            {currentQuestion.options.map((option, index) => {
              const isSelected = feedback
                ? feedback.selectedIndex === index
                : selectedIndex === index;
              const isCorrect = Boolean(feedback) && feedback.correctIndex === index;
              const isWrongSelected = Boolean(feedback) && isSelected && !feedback.correct;
              let stateClass = "";
              if (feedback) {
                if (isCorrect) stateClass = "option-correct";
                else if (isWrongSelected) stateClass = "option-wrong";
                else stateClass = "option-dim";
              } else if (isSelected) {
                stateClass = "option-selected";
              }

              return (
                <button
                  key={index}
                  type="button"
                  className={`quiz-option ${stateClass}`}
                  onClick={() => handleAnswer(index)}
                  disabled={Boolean(feedback) || submitting}
                  aria-pressed={isSelected}
                >
                  <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                  <span className="option-text">{option}</span>
                  <span className="option-mark" aria-hidden="true">
                    {isCorrect ? (
                      <CheckCircle2 size={24} />
                    ) : isWrongSelected ? (
                      <XCircle size={24} />
                    ) : submitting && isSelected ? (
                      <LoaderCircle size={22} className="spin" />
                    ) : (
                      <span className="option-radio" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {feedback ? (
            <div
              className={`quiz-feedback ${feedback.correct ? "good" : "bad"}`}
              role="status"
              aria-live="polite"
            >
              <span className="feedback-emoji" aria-hidden="true">
                {feedback.correct ? "🎉" : feedback.selectedIndex === -1 ? "⏰" : "💡"}
              </span>
              <div>
                <p className="feedback-title">
                  {feedback.correct
                    ? "Awesome job!"
                    : feedback.selectedIndex === -1
                      ? "Time's up! Here's the answer."
                      : "Not quite — keep going!"}
                </p>
                <p className="feedback-text">{feedback.explanation}</p>
              </div>
            </div>
          ) : null}

          {submitError ? (
            <div className="form-alert mt-4" role="alert">
              <span aria-hidden="true">📡</span>
              <span>{submitError} Tap an answer to try again.</span>
            </div>
          ) : null}

          {finishError ? (
            <div className="form-alert mt-4" role="alert">
              <span aria-hidden="true">📡</span>
              <span>{finishError}</span>
            </div>
          ) : null}

          <div className="quiz-card-footer">
            <div className="quiz-reward">
              {feedback ? (
                feedback.correct ? (
                  <>
                    <span className="reward-chip reward-xp">
                      <Sparkles size={15} /> +{feedback.xp} XP
                    </span>
                    <span className="reward-chip reward-coins">
                      <Coins size={15} /> +{feedback.coins} coins
                    </span>
                  </>
                ) : (
                  <span className="quiz-encourage">Every try helps your brain grow! 🌱</span>
                )
              ) : (
                <span className="quiz-encourage">
                  {submitting ? "Checking your answer…" : "Pick the answer you think is best."}
                </span>
              )}
            </div>

            {feedback ? (
              <button
                type="button"
                className="btn btn-success btn-lg quiz-next"
                onClick={handleNext}
                disabled={finishing}
              >
                {finishing ? <LoaderCircle size={19} className="spin" /> : null}
                {isLastQuestion ? "See My Results" : "Next Question"}
                {!finishing ? <ArrowRight size={19} /> : null}
              </button>
            ) : null}
          </div>
        </div>

        <p className="quiz-footnote">
          <Check size={14} /> {game.tagline}
        </p>
      </main>

      <Modal
        open={showLeave}
        onClose={() => setShowLeave(false)}
        title="Leave this quest?"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-white" onClick={() => setShowLeave(false)}>
              Stay and play
            </button>
            <button type="button" className="btn btn-danger" onClick={leaveQuest}>
              Leave quest
            </button>
          </>
        }
      >
        <p className="modal-text">
          Your answers in this quest won&apos;t be saved. You can always start it
          again from the adventure map.
        </p>
      </Modal>
    </div>
  );
}
