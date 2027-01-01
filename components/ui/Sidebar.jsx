import Link from "next/link";

/**
 * Sidebar — navy navigation rail (desktop / tablet landscape).
 * `items`: [{ href, label, icon: LucideIcon, active, badge }]
 * `header`: brand node (e.g. <Logo />) · `footer`: optional account block
 */
export default function Sidebar({
  items = [],
  header = null,
  footer = null,
  label = "Main navigation",
  className = "",
}) {
  return (
    <aside className={`ui-sidebar ${className}`.trim()}>
      {header ? <div className="ui-sidebar-head">{header}</div> : null}

      <nav className="ui-sidebar-nav" aria-label={label}>
        <ul>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href || item.label}>
                <Link
                  href={item.href || "#"}
                  className={`ui-sidebar-link ${item.active ? "is-active" : ""}`.trim()}
                  aria-current={item.active ? "page" : undefined}
                >
                  {Icon ? <Icon size={20} strokeWidth={2.4} aria-hidden="true" /> : null}
                  <span>{item.label}</span>
                  {item.badge ? <span className="ui-sidebar-badge">{item.badge}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {footer ? <div className="ui-sidebar-foot">{footer}</div> : null}
    </aside>
  );
}
