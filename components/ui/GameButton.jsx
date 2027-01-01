import Link from "next/link";

/**
 * GameButton — the single button primitive for children's screens.
 *
 *   <GameButton variant="success" size="lg" href="/games" iconRight={<ArrowRight />}>
 *     Play now
 *   </GameButton>
 *
 * Variants: primary (blue) · success (green) · purple · gold · white · navy · danger · ghost
 * Sizes: sm · md · lg · xl   Shape: rounded (default) · pill   Prop full → full width
 * Minimum height is 48px at every size.
 */
export default function GameButton({
  children,
  variant = "primary",
  size = "md",
  shape = "rounded",
  icon = null,
  iconRight = null,
  href,
  full = false,
  disabled = false,
  className = "",
  type = "button",
  ...rest
}) {
  const classes = [
    "ui-btn",
    `ui-btn-${variant}`,
    `ui-btn-${size}`,
    shape === "pill" ? "ui-btn-pill" : "",
    full ? "ui-btn-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {icon ? (
        <span className="ui-btn-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="ui-btn-label">{children}</span>
      {iconRight ? (
        <span className="ui-btn-icon" aria-hidden="true">
          {iconRight}
        </span>
      ) : null}
    </>
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled} {...rest}>
      {content}
    </button>
  );
}
