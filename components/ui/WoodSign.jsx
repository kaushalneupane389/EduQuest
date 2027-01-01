/**
 * WoodSign — painted wooden plank used for screen titles.
 * Variants: wood (default) · trophy (gold plaque, dark text)
 * Sizes: sm · md · lg
 */
export default function WoodSign({
  title,
  subtitle,
  variant = "wood",
  size = "md",
  icon = null,
  className = "",
}) {
  return (
    <div className={`ui-sign ui-sign-${variant} ui-sign-${size} ${className}`.trim()}>
      <span className="ui-sign-nail ui-sign-nail-l" aria-hidden="true" />
      <span className="ui-sign-nail ui-sign-nail-r" aria-hidden="true" />
      <div className="ui-sign-inner">
        {icon ? (
          <span className="ui-sign-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="ui-sign-text">
          <span className="ui-sign-title">{title}</span>
          {subtitle ? <span className="ui-sign-sub">{subtitle}</span> : null}
        </span>
      </div>
    </div>
  );
}
