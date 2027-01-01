import Link from "next/link";

/**
 * StatCard — a big friendly number card for the dashboard (Level, XP, Coins…).
 * Tones: blue · gold · green · purple · navy.
 * Pass `progress` (0–100) for a progress bar; `href` turns the card into a link.
 */
export default function StatCard({
  icon = null,
  label,
  value,
  sub,
  progress,
  progressLabel,
  tone = "blue",
  href,
  className = "",
}) {
  const classes = `ui-stat-card ui-stat-${tone} ${href ? "ui-stat-card-link" : ""} ${className}`
    .replace(/\s+/g, " ")
    .trim();

  const hasProgress = typeof progress === "number" && Number.isFinite(progress);
  const pct = hasProgress ? Math.max(0, Math.min(100, Math.round(progress))) : 0;

  const body = (
    <>
      <div className="ui-stat-card-top">
        {icon ? (
          <span className="ui-stat-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="ui-stat-label">{label}</span>
      </div>
      <div className="ui-stat-value">{value}</div>
      {hasProgress ? (
        <div
          className="ui-stat-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={progressLabel || label}
        >
          <span className="ui-stat-progress-fill" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      {progressLabel || sub ? (
        <div className="ui-stat-sub">{progressLabel || sub}</div>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }

  return <div className={classes}>{body}</div>;
}
