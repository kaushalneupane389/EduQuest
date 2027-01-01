import Link from "next/link";

/**
 * BottomNav — phone navigation bar that replaces the sidebar under 1024px.
 * `items`: [{ href, label, shortLabel?, icon: LucideIcon, active }] (3–5 items)
 * `shortLabel` is shown on narrow phones; `label` stays the accessible name.
 * Pass `static` to render it inline (previews, styleguide).
 */
export default function BottomNav({
  items = [],
  label = "Main navigation",
  static: isStatic = false,
  className = "",
}) {
  return (
    <nav
      className={`ui-bottom-nav ${isStatic ? "ui-bottom-nav-static" : ""} ${className}`.trim()}
      aria-label={label}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href || item.label}
            href={item.href || "#"}
            className={`ui-bottom-link ${item.active ? "is-active" : ""}`.trim()}
            aria-current={item.active ? "page" : undefined}
            aria-label={item.shortLabel ? item.label : undefined}
            title={item.shortLabel ? item.label : undefined}
          >
            {Icon ? <Icon size={22} strokeWidth={2.4} aria-hidden="true" /> : null}
            <span>{item.shortLabel || item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
