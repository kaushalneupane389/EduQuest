"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import SaveProgressModal from "@/components/SaveProgressModal";
import LeaveGuestModal from "@/components/LeaveGuestModal";
import { apiFetch } from "@/lib/client";
import { AVATARS, formatDate, getFirstName } from "@/lib/games";
import { isSoundEnabled, playSound, setSoundEnabled } from "@/lib/sound";

export default function SettingsView() {
  const router = useRouter();
  const { user, setUser, logout, toast } = useAuth();
  const [saveOpen, setSaveOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const handleGuestSaved = (savedUser) => {
    setSaveOpen(false);
    setUser(savedUser);
    toast(`Progress saved! Welcome aboard, ${getFirstName(savedUser.name)}.`, "success");
  };

  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const onChange = (event) => setSoundOn(Boolean(event.detail));
    window.addEventListener("eduquest:sound", onChange);
    return () => window.removeEventListener("eduquest:sound", onChange);
  }, []);

  useEffect(() => {
    setName(user.name);
    setAvatar(user.avatar);
  }, [user.name, user.avatar]);

  const profileDirty = name.trim() !== user.name || avatar !== user.avatar;

  const saveProfile = async (event) => {
    event.preventDefault();
    if (savingProfile) return;
    setProfileError("");
    setProfileErrors({});
    setSavingProfile(true);
    try {
      const data = await apiFetch("/api/me", {
        method: "PATCH",
        body: { name: name.trim(), avatar },
      });
      setUser(data.user);
      toast("Profile updated. Looking good!", "success");
    } catch (error) {
      if (error.status === 401) {
        router.replace("/");
        return;
      }
      setProfileError(error.message);
      setProfileErrors(error.fields || {});
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePasswordField = (key) => (event) => {
    const value = event.target.value;
    setPasswords((current) => ({ ...current, [key]: value }));
    if (passwordErrors[key]) {
      setPasswordErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (savingPassword) return;
    setPasswordError("");
    setPasswordErrors({});

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordErrors({ confirmPassword: "The new passwords don't match yet." });
      return;
    }

    setSavingPassword(true);
    try {
      await apiFetch("/api/me/password", {
        method: "POST",
        body: {
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        },
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast("Password updated successfully.", "success");
    } catch (error) {
      if (error.status === 401) {
        router.replace("/");
        return;
      }
      setPasswordError(error.message);
      setPasswordErrors(error.fields || {});
    } finally {
      setSavingPassword(false);
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playSound("correct");
  };

  const testSound = () => {
    if (!soundOn) {
      toast("Turn sound effects on first.", "info");
      return;
    }
    playSound("correct");
  };

  return (
    <div className="stack-lg">
      <header className="page-heading">
        <span className="eyebrow">
          <ShieldCheck size={14} /> Make it yours
        </span>
        <h1>Settings</h1>
        <p>Update your explorer profile, password, and sound preferences.</p>
      </header>

      <div className="settings-grid">
        <div className="stack-lg">
          <section className="eq-card settings-card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Your profile</h2>
                <p className="card-sub">This is how you appear on the leaderboard and dashboard.</p>
              </div>
              <Avatar avatar={avatar} size="lg" />
            </div>

            {profileError ? (
              <div className="form-alert" role="alert">
                <span aria-hidden="true">🙈</span>
                <span>{profileError}</span>
              </div>
            ) : null}

            <form onSubmit={saveProfile} className="qm-form" noValidate>
              <div className="form-group">
                <span className="field-label">Avatar</span>
                <div className="avatar-picker avatar-picker-lg" role="radiogroup" aria-label="Choose your avatar">
                  {AVATARS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={avatar === item.id}
                      aria-label={item.label}
                      className={`avatar-choice ${avatar === item.id ? "active" : ""}`}
                      style={{ backgroundColor: item.color }}
                      onClick={() => setAvatar(item.id)}
                    >
                      <span aria-hidden="true">{item.emoji}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="field-label" htmlFor="settings-name">Display name</label>
                  <div className="field">
                    <User size={18} className="field-icon" aria-hidden="true" />
                    <input
                      id="settings-name"
                      className={`input has-icon ${profileErrors.name ? "input-error" : ""}`}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={60}
                      autoComplete="name"
                    />
                  </div>
                  {profileErrors.name ? <p className="field-error">{profileErrors.name}</p> : null}
                </div>

                <div className="form-group">
                  <label className="field-label" htmlFor="settings-email">Email address</label>
                  <div className="field">
                    <Mail size={18} className="field-icon" aria-hidden="true" />
                    <input
                      id="settings-email"
                      className="input has-icon input-readonly"
                      value={user.email || "Not saved yet"}
                      readOnly
                      aria-readonly="true"
                    />
                  </div>
                  <p className="field-hint mt-1">
                    {user.isGuest
                      ? "Save your progress to add an email and password."
                      : "Login email can't be changed here."}
                  </p>
                </div>
              </div>

              <div className="settings-inline-info">
                <span className="chip chip-neutral">
                  {user.role === "teacher"
                    ? "Teacher account"
                    : user.isGuest
                      ? "Guest explorer"
                      : `${user.grade} explorer`}
                </span>
                <span className="chip chip-level">Level {user.level?.level || 1}</span>
                <span className="chip chip-neutral">Joined {formatDate(user.createdAt)}</span>
              </div>

              <div className="qm-form-actions">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={savingProfile || !profileDirty}
                >
                  {savingProfile ? <LoaderCircle size={19} className="spin" /> : <Save size={19} />}
                  {savingProfile ? "Saving…" : profileDirty ? "Save changes" : "Saved"}
                  {!savingProfile && !profileDirty ? <Check size={18} /> : null}
                </button>
              </div>
            </form>
          </section>

          {user.isGuest ? (
            <section className="eq-card settings-card guest-save-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Save my progress</h2>
                  <p className="card-sub">You&apos;re playing as a guest on this device.</p>
                </div>
                <span className="card-head-icon card-head-icon-gold" aria-hidden="true">
                  <Save size={20} />
                </span>
              </div>
              <p className="guest-save-copy">
                Create a free account and your stars, coins, badges and unlocked
                stages come with you — on any device, any day.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-lg btn-block"
                onClick={() => setSaveOpen(true)}
              >
                <Save size={19} /> Save my progress
              </button>
              <p className="field-hint mt-3">
                Free forever. Everything you have earned as a guest carries over.
              </p>
            </section>
          ) : (
          <section className="eq-card settings-card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Change password</h2>
                <p className="card-sub">Use at least 8 characters with a letter and a number.</p>
              </div>
              <span className="card-head-icon" aria-hidden="true">
                <KeyRound size={20} />
              </span>
            </div>

            {passwordError ? (
              <div className="form-alert" role="alert">
                <span aria-hidden="true">🔐</span>
                <span>{passwordError}</span>
              </div>
            ) : null}

            <form onSubmit={savePassword} className="qm-form" noValidate>
              <div className="form-group">
                <label className="field-label" htmlFor="settings-current">
                  Current password
                </label>
                <div className="field">
                  <LockKeyhole size={18} className="field-icon" aria-hidden="true" />
                  <input
                    id="settings-current"
                    type={showPasswords ? "text" : "password"}
                    className={`input has-icon has-trailing ${passwordErrors.currentPassword ? "input-error" : ""}`}
                    value={passwords.currentPassword}
                    onChange={updatePasswordField("currentPassword")}
                    autoComplete="current-password"
                    placeholder="Your current password"
                  />
                  <button
                    type="button"
                    className="field-trailing-btn"
                    onClick={() => setShowPasswords((value) => !value)}
                    aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                  >
                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {passwordErrors.currentPassword ? (
                  <p className="field-error">{passwordErrors.currentPassword}</p>
                ) : null}
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="field-label" htmlFor="settings-new">New password</label>
                  <input
                    id="settings-new"
                    type={showPasswords ? "text" : "password"}
                    className={`input ${passwordErrors.newPassword ? "input-error" : ""}`}
                    value={passwords.newPassword}
                    onChange={updatePasswordField("newPassword")}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                  />
                  {passwordErrors.newPassword ? (
                    <p className="field-error">{passwordErrors.newPassword}</p>
                  ) : null}
                </div>
                <div className="form-group">
                  <label className="field-label" htmlFor="settings-confirm">Confirm new password</label>
                  <input
                    id="settings-confirm"
                    type={showPasswords ? "text" : "password"}
                    className={`input ${passwordErrors.confirmPassword ? "input-error" : ""}`}
                    value={passwords.confirmPassword}
                    onChange={updatePasswordField("confirmPassword")}
                    autoComplete="new-password"
                    placeholder="Type it once more"
                  />
                  {passwordErrors.confirmPassword ? (
                    <p className="field-error">{passwordErrors.confirmPassword}</p>
                  ) : null}
                </div>
              </div>

              <div className="qm-form-actions">
                <button type="submit" className="btn btn-primary btn-lg" disabled={savingPassword}>
                  {savingPassword ? <LoaderCircle size={19} className="spin" /> : <KeyRound size={19} />}
                  {savingPassword ? "Updating…" : "Update password"}
                </button>
              </div>
            </form>
          </section>
          )}
        </div>

        <div className="stack-lg">
          <section className="eq-card settings-card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Sound &amp; fun</h2>
                <p className="card-sub">Chimes make every correct answer feel extra sweet.</p>
              </div>
              <span className="card-head-icon card-head-icon-gold" aria-hidden="true">
                {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
              </span>
            </div>

            <div className="sound-row">
              <div>
                <p className="sound-title">Sound effects</p>
                <p className="sound-sub">
                  Cheerful chimes for correct answers and gentle boings for wrong ones.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundOn}
                aria-label="Toggle sound effects"
                className={`switch ${soundOn ? "on" : ""}`}
                onClick={toggleSound}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <button type="button" className="btn btn-white btn-block mt-4" onClick={testSound}>
              {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
              {soundOn ? "Play a test chime" : "Sound is turned off"}
            </button>
          </section>

          <section className="eq-card settings-card settings-account">
            <div className="card-head">
              <div>
                <h2 className="card-title">Account</h2>
                <p className="card-sub">
                  {user.isGuest
                    ? "Playing as a guest on this device"
                    : `Signed in as ${user.email}`}
                </p>
              </div>
              <span className="card-head-icon" aria-hidden="true">
                <ShieldCheck size={20} />
              </span>
            </div>

            <div className="account-box">
              <Avatar avatar={user.avatar} size="lg" />
              <div className="min-w-0">
                <p className="account-name">{user.name}</p>
                <p className="account-role">
                  {user.role === "teacher"
                    ? "Teacher account"
                    : user.isGuest
                      ? "Guest explorer"
                      : `${user.grade} · Student`}
                </p>
              </div>
            </div>

            <p className="account-note">
              {user.role === "teacher"
                ? "Your question bank and class reports stay connected to this account."
                : user.isGuest
                  ? "Your stars, coins and badges are only on this device. Save your progress to keep them."
                  : "Your stars, coins, badges, and quest progress are saved to this account."}
            </p>

            <button
              type="button"
              className="btn btn-danger btn-block"
              onClick={user.isGuest ? () => setLeaveOpen(true) : logout}
            >
              <LogOut size={18} /> Log out of EduQuest
            </button>
          </section>
        </div>
      </div>

      {user.isGuest ? (
        <>
          <SaveProgressModal
            open={saveOpen}
            onClose={() => setSaveOpen(false)}
            guest={user}
            onSaved={handleGuestSaved}
          />
          <LeaveGuestModal
            open={leaveOpen}
            onClose={() => setLeaveOpen(false)}
            onSave={() => {
              setLeaveOpen(false);
              setSaveOpen(true);
            }}
            onLeave={logout}
          />
        </>
      ) : null}
    </div>
  );
}
