"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Mail,
  Save,
  User,
} from "lucide-react";
import Modal from "@/components/Modal";
import { apiFetch } from "@/lib/client";
import { AVATARS, GRADE_OPTIONS } from "@/lib/games";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  grade: "Grade 5",
  avatar: "fox",
};

/**
 * "Save my progress" — turns the current guest into a real account in place.
 * On success the server returns the upgraded user; `onSaved(user)` receives it.
 * If anything fails (email taken, weak password, network) the guest record and
 * session stay exactly as they were.
 */
export default function SaveProgressModal({ open, onClose, guest, onSaved }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [emailTaken, setEmailTaken] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      ...EMPTY_FORM,
      name: guest?.name || "",
      grade: guest?.grade || "Grade 5",
      avatar: guest?.avatar || "fox",
    });
    setShowPassword(false);
    setSubmitting(false);
    setFormError("");
    setFieldErrors({});
    setEmailTaken(false);
  }, [open, guest?.name, guest?.grade, guest?.avatar]);

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setFormError("");
    setFieldErrors({});
    setEmailTaken(false);
    setSubmitting(true);
    try {
      const data = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: {
          name: form.name,
          email: form.email,
          password: form.password,
          grade: form.grade,
          avatar: form.avatar,
        },
      });
      onSaved?.(data.user);
    } catch (error) {
      setFormError(error.message);
      setFieldErrors(error.fields || {});
      if (error.status === 409) setEmailTaken(true);
      setSubmitting(false);
    }
  };

  const goLogin = () => {
    onClose?.();
    router.push("/");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Save my progress"
      size="md"
      footer={
        <>
          <button
            type="button"
            className="btn btn-white"
            onClick={onClose}
            disabled={submitting}
          >
            Not now
          </button>
          <button
            type="submit"
            form="save-progress-form"
            className="btn btn-primary btn-lg"
            disabled={submitting}
          >
            {submitting ? (
              <LoaderCircle size={19} className="spin" />
            ) : (
              <Save size={19} />
            )}
            {submitting ? "Saving…" : "Save my progress"}
          </button>
        </>
      }
    >
      <p className="modal-text">
        Create a free account and everything you have earned — stars, coins,
        badges and unlocked stages — comes with you.
      </p>

      {formError ? (
        <div className="form-alert" role="alert">
          <span aria-hidden="true">🙈</span>
          <span>{formError}</span>
        </div>
      ) : null}

      <form id="save-progress-form" className="qm-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="field-label" htmlFor="save-name">
            Your name
          </label>
          <div className="field">
            <User size={18} className="field-icon" aria-hidden="true" />
            <input
              id="save-name"
              name="name"
              className={`input has-icon ${fieldErrors.name ? "input-error" : ""}`}
              value={form.name}
              onChange={update("name")}
              autoComplete="name"
              maxLength={60}
              required
            />
          </div>
          {fieldErrors.name ? <p className="field-error">{fieldErrors.name}</p> : null}
        </div>

        <div className="form-group">
          <label className="field-label" htmlFor="save-email">
            Email address
          </label>
          <div className="field">
            <Mail size={18} className="field-icon" aria-hidden="true" />
            <input
              id="save-email"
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

        <div className="form-group">
          <div className="flex items-center justify-between gap-3">
            <label className="field-label" htmlFor="save-password">
              Password
            </label>
            <span className="field-hint">8+ characters, with a letter and a number</span>
          </div>
          <div className="field">
            <LockKeyhole size={18} className="field-icon" aria-hidden="true" />
            <input
              id="save-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className={`input has-icon has-trailing ${fieldErrors.password ? "input-error" : ""}`}
              placeholder="Create a strong password"
              value={form.password}
              onChange={update("password")}
              autoComplete="new-password"
              minLength={8}
              required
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
          {fieldErrors.password ? (
            <p className="field-error">{fieldErrors.password}</p>
          ) : null}
        </div>

        <div className="form-row-two">
          <div className="form-group">
            <label className="field-label" htmlFor="save-grade">
              Grade
            </label>
            <div className="field">
              <GraduationCap size={18} className="field-icon" aria-hidden="true" />
              <select
                id="save-grade"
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
            <span className="field-label">Your buddy</span>
            <div
              className="avatar-picker avatar-picker-sm"
              role="radiogroup"
              aria-label="Choose your avatar"
            >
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
      </form>

      {emailTaken ? (
        <div className="guest-modal-alt">
          <p>That email already has an account. Log in there and your guest stars will join it.</p>
          <button type="button" className="btn btn-white btn-block" onClick={goLogin}>
            <LogIn size={18} /> Log in instead
          </button>
        </div>
      ) : (
        <p className="guest-modal-alt-note">
          Already have an account?{" "}
          <button type="button" className="link-btn" onClick={goLogin}>
            Log in instead
          </button>
        </p>
      )}
    </Modal>
  );
}
