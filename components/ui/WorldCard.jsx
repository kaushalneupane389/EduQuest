import { ArrowRight, Star } from "lucide-react";
import Art from "./Art";
import GameButton from "./GameButton";

/**
 * WorldCard — a game world card.
 *   variant="dashboard"  image on top, white body, Play button (dashboard "Your Games")
 *   variant="adventure"  full-bleed art, title + blurb + Play pill on top (Choose Your Adventure)
 * Themes: forest (green, Science Forest) · kingdom (purple, Math Kingdom)
 *
 * `art` is a key from lib/art.js. `stars`/`totalStars` add a stars chip over the art;
 * `progress` (0–100) + `progressLabel` add a progress bar on the dashboard variant.
 */
export default function WorldCard({
  art,
  title,
  blurb,
  theme = "forest",
  variant = "dashboard",
  href = "/games",
  ctaLabel = "Play Now",
  stars,
  totalStars,
  progress,
  progressLabel,
  className = "",
}) {
  const tone = theme === "kingdom" ? "math" : "science";
  const buttonVariant = theme === "kingdom" ? "primary" : "success";
  const showStars = typeof stars === "number" && typeof totalStars === "number";
  const hasProgress = typeof progress === "number" && Number.isFinite(progress);
  const pct = hasProgress ? Math.max(0, Math.min(100, Math.round(progress))) : 0;

  if (variant === "adventure") {
    return (
      <article className={`ui-world-card ui-world-card-adventure ui-tone-${tone} ${className}`.trim()}>
        <Art
          name={art}
          fill
          fit="cover"
          sizes="(max-width: 900px) 100vw, 50vw"
          alt=""
          className="ui-world-card-art"
        />
        <div className="ui-world-card-shade" aria-hidden="true" />
        {showStars ? (
          <span className="ui-world-card-stars">
            <Star size={15} fill="currentColor" aria-hidden="true" />
            <span>
              {stars}/{totalStars} stars
            </span>
          </span>
        ) : null}
        <div className="ui-world-card-body">
          <h3 className="ui-world-card-title">{title}</h3>
          <p className="ui-world-card-blurb">{blurb}</p>
          <GameButton
            href={href}
            variant={buttonVariant}
            shape="pill"
            size="lg"
            className="ui-world-card-cta"
          >
            {ctaLabel}
          </GameButton>
        </div>
      </article>
    );
  }

  return (
    <article className={`ui-world-card ui-world-card-dash ui-tone-${tone} ${className}`.trim()}>
      <div className="ui-world-card-media">
        <Art
          name={art}
          fill
          fit="cover"
          sizes="(max-width: 768px) 100vw, 50vw"
          alt=""
        />
        {showStars ? (
          <span className="ui-world-card-stars">
            <Star size={14} fill="currentColor" aria-hidden="true" />
            <span>
              {stars}/{totalStars}
            </span>
          </span>
        ) : null}
      </div>
      <div className="ui-world-card-content">
        <h3 className="ui-world-card-title">{title}</h3>
        <p className="ui-world-card-blurb">{blurb}</p>
        {hasProgress ? (
          <div className="ui-world-card-progress">
            <div
              className="ui-world-card-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label={`${title} progress`}
            >
              <span style={{ width: `${pct}%` }} />
            </div>
            {progressLabel ? (
              <span className="ui-world-card-progress-label">{progressLabel}</span>
            ) : null}
          </div>
        ) : null}
        <GameButton
          href={href}
          variant={buttonVariant}
          shape="pill"
          iconRight={<ArrowRight size={18} />}
          className="ui-world-card-cta"
        >
          {ctaLabel}
        </GameButton>
      </div>
    </article>
  );
}
