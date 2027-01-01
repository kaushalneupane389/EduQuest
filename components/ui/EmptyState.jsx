import Art from "./Art";

/**
 * EmptyState — friendly message plus one clear next step.
 * Pass `art` (key from lib/art.js) or `icon` (lucide element) for the illustration.
 * Tones: default · forest · kingdom
 */
export default function EmptyState({
  art,
  icon = null,
  title,
  message,
  action = null,
  tone = "default",
  className = "",
}) {
  return (
    <div className={`ui-empty ui-empty-${tone} ${className}`.trim()}>
      {art ? (
        <Art name={art} fit="contain" className="ui-empty-art" alt="" />
      ) : icon ? (
        <span className="ui-empty-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <h3 className="ui-empty-title">{title}</h3>
      {message ? <p className="ui-empty-message">{message}</p> : null}
      {action ? <div className="ui-empty-action">{action}</div> : null}
    </div>
  );
}
