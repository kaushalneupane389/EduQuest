import Link from "next/link";
import { Check, Lock, Star } from "lucide-react";

const STATUS_TEXT = {
  done: "Completed",
  current: "Ready to play",
  locked: "Locked",
};

/**
 * MapNode — one numbered stop on a level map.
 *   status="done"     green circle with the number, a tick badge and stars
 *   status="current"  blue circle with a pulsing gold ring and a "Play now" hint
 *   status="locked"   grey circle with a padlock and a hint explaining how to unlock
 *
 * Locked nodes are not links. Done/current nodes become a link when `href` is
 * passed, or a button when `onClick` is passed.
 */
export default function MapNode({
  number,
  title,
  status = "locked",
  stars = 0,
  maxStars = 3,
  hint,
  href,
  onClick,
  size = "md",
  showLabel = true,
  className = "",
}) {
  const safeStatus = ["done", "current", "locked"].includes(status) ? status : "locked";
  const interactive = safeStatus !== "locked" && Boolean(href || onClick);

  const caption = title || `Stage ${number}`;
  const ariaLabel = [
    `Stage ${number}`,
    title ? `: ${title}` : "",
    `. ${STATUS_TEXT[safeStatus]}`,
    safeStatus === "done" ? `, ${stars} of ${maxStars} stars` : "",
    safeStatus === "current" ? ". Play now" : "",
    safeStatus === "locked" && hint ? `. ${hint}` : "",
  ].join("");

  const classes = `ui-node ui-node-${safeStatus} ui-node-${size} ${className}`.trim();

  const content = (
    <>
      <span className="ui-node-circle">
        {safeStatus === "locked" ? (
          <Lock size={size === "lg" ? 32 : 26} strokeWidth={2.6} aria-hidden="true" />
        ) : (
          <>
            <span className="ui-node-number">{number}</span>
            {safeStatus === "done" ? (
              <span className="ui-node-tick" aria-hidden="true">
                <Check size={15} strokeWidth={3.4} />
              </span>
            ) : null}
          </>
        )}
      </span>

      {safeStatus === "done" ? (
        <span className="ui-node-stars" aria-hidden="true">
          {Array.from({ length: maxStars }, (_, index) => (
            <Star
              key={index}
              size={15}
              strokeWidth={2.4}
              className={index < stars ? "is-on" : "is-off"}
              fill={index < stars ? "currentColor" : "none"}
            />
          ))}
        </span>
      ) : null}

      {showLabel ? (
        <span className="ui-node-label">
          <span className="ui-node-title">{caption}</span>
          {safeStatus === "locked" ? (
            <span className="ui-node-hint">{hint || "Finish the stage before it to open this one."}</span>
          ) : null}
          {safeStatus === "current" ? (
            <span className="ui-node-hint ui-node-hint-go">{hint || "Play now"}</span>
          ) : null}
          {safeStatus === "done" && hint ? (
            <span className="ui-node-hint">{hint}</span>
          ) : null}
        </span>
      ) : null}
    </>
  );

  if (interactive && href) {
    return (
      <Link href={href} className={classes} aria-label={ariaLabel}>
        {content}
      </Link>
    );
  }

  if (interactive && onClick) {
    return (
      <button type="button" className={classes} aria-label={ariaLabel} onClick={onClick}>
        {content}
      </button>
    );
  }

  return (
    <div className={classes} role="img" aria-label={ariaLabel} title={hint || ariaLabel}>
      {content}
    </div>
  );
}
