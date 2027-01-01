import Link from "next/link";

/**
 * StatPill — compact counter for the top bar, e.g. level, coins, stars.
 * Tones: gold · blue · green · purple · white · navy. Pass href to make it a link.
 * Icons come from lucide-react (passed as `icon`); always pair an icon with a value/label.
 */
export default function StatPill({
  icon = null,
  value,
  label,
  tone = "white",
  href,
  className = "",
  iconLabel,
}) {
  const classes = `ui-pill ui-pill-${tone} ${className}`.trim();
  const content = (
    <>
      {icon ? (
        <span className="ui-pill-chip" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="ui-pill-value">{value}</span>
      {label ? <span className="ui-pill-label">{label}</span> : null}
      {iconLabel && !label ? <span className="sr-only">{iconLabel}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return <span className={classes}>{content}</span>;
}
