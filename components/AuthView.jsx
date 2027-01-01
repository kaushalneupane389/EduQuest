"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Play,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import Logo from "@/components/Logo";
import { apiFetch } from "@/lib/client";
import { AVATARS, GRADE_OPTIONS } from "@/lib/games";

const INITIAL = {
  name: "",
  email: "",
  password: "",
  grade: "Grade 5",
  avatar: "fox",
};

export default function AuthView() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(INITIAL);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [existingGuest, setExistingGuest] = useState(null);
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState("");

  const isLogin = mode === "login";

  // A guest can open this page to log in: their stars then join that account.
  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/session")
      .then((data) => {
        if (!active) return;
        if (data?.user?.isGuest) {
          setExistingGuest(data.user);
          setMode("login");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const startGuest = async () => {
    if (guestBusy) return;
    setGuestError("");
    setGuestBusy(true);
    try {
      await apiFetch("/api/auth/guest", { method: "POST" });
      router.replace("/games");
    } catch (error) {
      setGuestError(error.message || "We couldn't start a game right now. Please try again.");
      setGuestBusy(false);
    }
  };

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setFormError("");
    setFieldErrors({});
    setShowPassword(false);
  };

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const fillDemo = (role) => {
    setMode("login");
    setFormError("");
    setFieldErrors({});
    setShowPassword(false);
    setForm((current) => ({
      ...current,
      email: role === "student" ? "alex@eduquest.app" : "teacher@eduquest.app",
      password: role === "student" ? "Quest1234!" : "Teach1234!",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setFormError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      const payload = isLogin
        ? { email: form.email, password: form.password }
        : {
            name: form.name,
            email: form.email,
            password: form.password,
            grade: form.grade,
            avatar: form.avatar,
          };
      await apiFetch(isLogin ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        body: payload,
      });
      router.replace("/dashboard");
    } catch (error) {
      setFormError(error.message);
      setFieldErrors(error.fields || {});
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="EduQuest adventure">
        <Image
          src="/images/eduquest-hero.webp"
          alt="A young explorer pointing toward a magical storybook castle"
          fill
          preload
          sizes="(max-width: 980px) 100vw, 52vw"
          className="auth-hero-image"
        />
        <div className="auth-hero-overlay" aria-hidden="true" />
        <div className="auth-hero-top">
          <Logo variant="light" size="lg" href="/" />
          <span className="hero-safety">
            <ShieldCheck size={15} />
            Safe &amp; kid-friendly
          </span>
        </div>
        <div className="auth-hero-copy">
          <span className="hero-kicker">
            <Sparkles size={15} />
            Learning feels like play
          </span>
          <h1>Turn every question into an adventure.</h1>
          <p>
            Play story-driven science and math quests, collect stars, and watch
            your confidence grow one step at a time.
          </p>
          <div className="hero-badges">
            <span className="hero-badge">🔬 Science Forest</span>
            <span className="hero-badge">🏰 Math Kingdom</span>
            <span className="hero-badge">⭐ Stars &amp; badges</span>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="eyebrow">{isLogin ? "Welcome back, explorer!" : "Your adventure starts here"}</span>
            <h2>{isLogin ? "Log in to keep exploring" : "Create your free account"}</h2>
            <p>
              {isLogin
                ? "Your quests, stars, and badges are waiting for you."
                : "Pick an avatar, choose your grade, and jump into your first quest."}
            </p>
          </div>

          <div className="guest-cta">
            {existingGuest ? (
              <p className="guest-cta-note">
                You&apos;re playing as <strong>{existingGuest.name}</strong>. Log in below and
                your stars will join that account.
              </p>
            ) : null}
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block guest-cta-btn"
              onClick={startGuest}
              disabled={guestBusy}
            >
              {guestBusy ? (
                <LoaderCircle size={20} className="spin" />
              ) : (
                <Play size={20} fill="currentColor" aria-hidden="true" />
              )}
              {guestBusy
                ? "Getting your adventure ready…"
                : existingGuest
                  ? "Keep playing"
                  : "Play now"}
            </button>
            <p className="guest-cta-sub">
              {existingGuest
                ? "Jump straight back in — no password needed."
                : "No sign-up needed. One tap and you're playing."}
            </p>
            {guestError ? (
              <div className="form-alert" role="alert">
                <span aria-hidden="true">🙈</span>
                <span>{guestError}</span>
              </div>
            ) : null}
          </div>

          <div className="auth-or" aria-hidden="true">
            <span>or save your progress with an account</span>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Login or sign up">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              className={`auth-tab ${isLogin ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              className={`auth-tab ${!isLogin ? "active" : ""}`}
              onClick={() => switchMode("signup")}
            >
              Sign Up
            </button>
          </div>

          <div className="auth-form-card">
            {formError ? (
              <div className="form-alert" role="alert">
                <span aria-hidden="true">🙈</span>
                <span>{formError}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate={false}>
              {!isLogin ? (
                <div className="form-group">
                  <label className="field-label" htmlFor="auth-name">
                    Your name
                  </label>
                  <div className="field">
                    <User size={18} className="field-icon" aria-hidden="true" />
                    <input
                      id="auth-name"
                      name="name"
                      className={`input has-icon ${fieldErrors.name ? "input-error" : ""}`}
                      placeholder="e.g. Alex Morgan"
                      value={form.name}
                      onChange={update("name")}
                      autoComplete="name"
                      required
                      maxLength={60}
                    />
                  </div>
                  {fieldErrors.name ? <p className="field-error">{fieldErrors.name}</p> : null}
                </div>
              ) : null}

              <div className="form-group">
                <label className="field-label" htmlFor="auth-email">
                  Email address
                </label>
                <div className="field">
                  <Mail size={18} className="field-icon" aria-hidden="true" />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    className={`input has-icon ${fieldErrors.email ? "input-error" : ""}`}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={update("email")}
                    autoComplete="email"
                    inputMode="email"
                    required
                  />
                </div>
                {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
              </div>

              {!isLogin ? (
                <div className="form-row-two">
                  <div className="form-group">
                    <label className="field-label" htmlFor="auth-grade">
                      Grade
                    </label>
                    <div className="field">
                      <GraduationCap size={18} className="field-icon" aria-hidden="true" />
                      <select
                        id="auth-grade"
                        name="grade"
                        className="input has-icon select"
                        value={form.grade}
                        onChange={update("grade")}
                      >
                        {GRADE_OPTIONS.map((grade) => (
                          <option key={grade} value={grade}>
                            {grade}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <span className="field-label">Choose your buddy</span>
                    <div className="avatar-picker" role="radiogroup" aria-label="Choose your avatar">
                      {AVATARS.map((avatar) => (
                        <button
                          key={avatar.id}
                          type="button"
                          role="radio"
                          aria-checked={form.avatar === avatar.id}
                          aria-label={avatar.label}
                          className={`avatar-choice ${form.avatar === avatar.id ? "active" : ""}`}
                          style={{ backgroundColor: avatar.color }}
                          onClick={() => setForm((current) => ({ ...current, avatar: avatar.id }))}
                        >
                          <span aria-hidden="true">{avatar.emoji}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="form-group">
                <div className="flex items-center justify-between gap-3">
                  <label className="field-label" htmlFor="auth-password">
                    Password
                  </label>
                  {!isLogin ? (
                    <span className="field-hint">8+ characters, with a letter and a number</span>
                  ) : null}
                </div>
                <div className="field">
                  <LockKeyhole size={18} className="field-icon" aria-hidden="true" />
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className={`input has-icon has-trailing ${fieldErrors.password ? "input-error" : ""}`}
                    placeholder={isLogin ? "Enter your password" : "Create a strong password"}
                    value={form.password}
                    onChange={update("password")}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    required
                    minLength={isLogin ? undefined : 8}
                  />
                  <button
                    type="button"
                    className="field-trailing-btn"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {fieldErrors.password ? <p className="field-error">{fieldErrors.password}</p> : null}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg btn-block auth-submit"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={20} className="spin" />
                    {isLogin ? "Logging in…" : "Creating your account…"}
                  </>
                ) : (
                  <>
                    {isLogin ? "Login" : "Start my adventure"}
                    <ArrowRight size={19} />
                  </>
                )}
              </button>
            </form>

            {isLogin ? (
              <div className="demo-box">
                <div className="demo-box-head">
                  <span>
                    <Sparkles size={14} /> Just looking around?
                  </span>
                  <span className="demo-box-note">Fill a demo account</span>
                </div>
                <div className="demo-buttons">
                  <button type="button" className="demo-btn" onClick={() => fillDemo("student")}>
                    <span aria-hidden="true">🦊</span> Student demo
                  </button>
                  <button type="button" className="demo-btn" onClick={() => fillDemo("teacher")}>
                    <span aria-hidden="true">🦉</span> Teacher demo
                  </button>
                </div>
              </div>
            ) : (
              <p className="auth-note">
                Student accounts are created here. Teachers sign in with the
                account invited by their school.
              </p>
            )}
          </div>

          <p className="auth-switch">
            {isLogin ? "New to EduQuest?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => switchMode(isLogin ? "signup" : "login")}>
              {isLogin ? "Create a free account" : "Log in instead"}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
