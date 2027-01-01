"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Coins,
  Gamepad2,
  Info,
  LayoutDashboard,
  LogOut,
  PencilRuler,
  Save,
  Settings,
  Sparkles,
  Star,
  Trophy,
  XCircle,
} from "lucide-react";
import Logo from "@/components/Logo";
import Avatar from "@/components/Avatar";
import LoadingScreen from "@/components/LoadingScreen";
import SaveProgressModal from "@/components/SaveProgressModal";
import LeaveGuestModal from "@/components/LeaveGuestModal";
import { apiFetch } from "@/lib/client";
import { formatNumber, getFirstName } from "@/lib/games";

const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AppShell.");
  }
  return context;
}

const STUDENT_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/games", label: "Games", icon: Gamepad2, match: "/games" },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/progress", label: "Progress", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const TEACHER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  {
    href: "/teacher/questions",
    label: "Manage Questions",
    shortLabel: "Questions",
    icon: PencilRuler,
    match: "/teacher",
  },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  {
    href: "/progress",
    label: "Reports",
    icon: ClipboardList,
    match: "/progress",
  },
  { href: "/settings", label: "Settings", icon: Settings },
];

const TOAST_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

export default function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);
  const [saveOpen, setSaveOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const loadUser = useCallback(async () => {
    setStatus("loading");
    setLoadError("");
    try {
      const data = await apiFetch("/api/me");
      setUser(data.user);
      setStatus("ready");
    } catch (error) {
      if (error.status === 401) {
        router.replace("/");
        return;
      }
      setLoadError(error.message);
      setStatus("error");
    }
  }, [router]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const toast = useCallback((message, type = "success") => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((current) => [...current.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, clear the local session view.
    }
    setUser(null);
    router.replace("/");
    router.refresh();
  }, [router]);

  // Guests get a warning first: logging out throws their progress away.
  const requestLogout = useCallback(() => {
    if (user?.isGuest) {
      setLeaveOpen(true);
      return;
    }
    logout();
  }, [user, logout]);

  const handleGuestSaved = useCallback(
    (savedUser) => {
      setSaveOpen(false);
      setUser(savedUser);
      toast(`Progress saved! Welcome aboard, ${getFirstName(savedUser.name)}.`, "success");
    },
    [setUser, toast],
  );

  const contextValue = useMemo(
    () => ({
      user,
      setUser,
      refreshUser: loadUser,
      logout,
      toast,
    }),
    [user, loadUser, logout, toast],
  );

  if (status === "loading") {
    return <LoadingScreen message="Opening your adventure…" />;
  }

  if (status === "error" || !user) {
    return (
      <div className="app-error-screen">
        <div className="eq-card app-error-card">
          <div className="app-error-icon" aria-hidden="true">
            🧭
          </div>
          <h1>We couldn&apos;t open your space</h1>
          <p>{loadError || "Something went wrong while loading your account."}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" className="btn btn-primary" onClick={loadUser}>
              Try again
            </button>
            <button type="button" className="btn btn-white" onClick={logout}>
              Back to login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isTeacher = user.role === "teacher";
  const navItems = isTeacher ? TEACHER_NAV : STUDENT_NAV;
  const firstName = getFirstName(user.name);
  const level = user.level || { level: 1, current: 0, needed: 500 };

  const isActive = (item) => {
    if (item.match) {
      return pathname === item.href || pathname.startsWith(`${item.match}/`) || pathname === item.match;
    }
    return pathname === item.href;
  };

  return (
    <AuthContext.Provider value={contextValue}>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-orb sidebar-orb-one" aria-hidden="true" />
          <div className="sidebar-orb sidebar-orb-two" aria-hidden="true" />
          <div className="sidebar-top">
            <Logo variant="light" size="md" href="/dashboard" />
          </div>

          <p className="nav-section-label">{isTeacher ? "Classroom" : "Explore"}</p>
          <nav className="sidebar-nav" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${active ? "active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="nav-icon">
                    <Icon size={20} strokeWidth={active ? 2.5 : 2.1} />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="sidebar-spacer" />

          <div className="side-tip">
            <span className="side-tip-icon" aria-hidden="true">
              {isTeacher ? <BookOpen size={18} /> : <Sparkles size={18} />}
            </span>
            <p>
              {isTeacher
                ? "Every great question sparks a new discovery."
                : "Small steps every day add up to big adventures."}
            </p>
          </div>

          <div className="side-profile">
            <Avatar avatar={user.avatar} size="md" />
            <div className="min-w-0">
              <p className="side-name">{user.name}</p>
              <p className="side-role">
                {isTeacher
                  ? "Teacher"
                  : user.isGuest
                    ? "Guest explorer"
                    : `${user.grade} · Lv. ${level.level}`}
              </p>
            </div>
          </div>

          <button type="button" className="nav-link nav-logout" onClick={requestLogout}>
            <span className="nav-icon">
              <LogOut size={20} />
            </span>
            <span>Logout</span>
          </button>
        </aside>

        <div className="app-main">
          <header className="topbar">
            <div className="topbar-left">
              <div className="topbar-mobile-logo">
                <Logo variant="dark" size="sm" href="/dashboard" showTag={false} />
              </div>
              <div className="topbar-greeting">
                <p className="topbar-hi">
                  Hi, {firstName}! <span aria-hidden="true">👋</span>
                </p>
                <p className="topbar-sub">
                  {isTeacher
                    ? "Teacher workspace"
                    : user.isGuest
                      ? "Guest explorer · progress not saved yet"
                      : `${user.grade} · Student explorer`}
                </p>
              </div>
            </div>

            <div className="topbar-right">
              {user.isGuest ? (
                <button
                  type="button"
                  className="topbar-save"
                  onClick={() => setSaveOpen(true)}
                  aria-label="Save my progress"
                >
                  <Save size={17} aria-hidden="true" />
                  <span className="topbar-save-text">Save my progress</span>
                </button>
              ) : null}
              {!isTeacher ? (
                <Link
                  href="/progress"
                  className="stat-pill stat-coins"
                  aria-label={`${user.coins} coins`}
                >
                  <span className="pill-icon pill-icon-coins">
                    <Coins size={16} />
                  </span>
                  <span>{formatNumber(user.coins)}</span>
                </Link>
              ) : (
                <span className="stat-pill stat-teacher">
                  <span className="pill-icon pill-icon-teacher">
                    <BookOpen size={15} />
                  </span>
                  <span>Teacher</span>
                </span>
              )}
              <Link
                href="/progress"
                className="stat-pill stat-level"
                aria-label={`Level ${level.level}`}
              >
                <span className="pill-icon pill-icon-star">
                  <Star size={15} fill="currentColor" />
                </span>
                <span>Lv. {level.level}</span>
              </Link>
              <Link
                href="/settings"
                className="topbar-avatar"
                aria-label="Open settings"
              >
                <Avatar avatar={user.avatar} size="sm" />
              </Link>
            </div>
          </header>

          <main className="page-wrap">
            <div key={pathname} className="page-enter">
              {children}
            </div>
          </main>
        </div>

        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`mobile-nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="mobile-nav-icon">
                  <Icon size={20} strokeWidth={active ? 2.6 : 2.1} />
                </span>
                <span>{item.shortLabel || item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((item) => {
          const Icon = TOAST_ICONS[item.type] || Info;
          return (
            <div key={item.id} className={`toast toast-${item.type}`} role="status">
              <Icon size={18} />
              <span>{item.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          );
        })}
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
    </AuthContext.Provider>
  );
}
