import { GraduationCap } from "lucide-react";

export default function LoadingScreen({
  message = "Packing your adventure…",
  fullScreen = true,
}) {
  return (
    <div
      className={fullScreen ? "loading-screen" : "loading-inline"}
      role="status"
      aria-live="polite"
    >
      <div className="loader-scene">
        <div className="loader-ring" aria-hidden="true">
          <span className="loader-dot loader-dot-a" />
          <span className="loader-dot loader-dot-b" />
          <span className="logo-mark loader-mark">
            <GraduationCap size={28} strokeWidth={2.6} />
          </span>
        </div>
        <div className="loader-word" aria-hidden="true">
          Edu<span>Quest</span>
        </div>
        <p className="loader-msg">{message}</p>
        <div className="loader-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
