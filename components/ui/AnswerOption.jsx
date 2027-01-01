import { CheckCircle2, XCircle } from "lucide-react";

const STATE_TEXT = {
  idle: "",
  chosen: "Selected",
  right: "Correct answer",
  wrong: "Not quite",
  dimmed: "",
};

/**
 * AnswerOption — one quiz answer.
 * States: idle · chosen · right · wrong · dimmed
 *
 * The state is never carried by colour alone: "right" shows a tick, "wrong"
 * shows a cross, and both add screen-reader text. Pass `onClick` to make it a
 * button (disabled automatically once the answer is marked).
 */
export default function AnswerOption({
  letter = "A",
  children,
  state = "idle",
  onClick,
  disabled = false,
  className = "",
  ...rest
}) {
  const safeState = ["idle", "chosen", "right", "wrong", "dimmed"].includes(state)
    ? state
    : "idle";
  const interactive = typeof onClick === "function";
  const isDisabled =
    disabled || safeState === "right" || safeState === "wrong" || safeState === "dimmed";

  const classes = `ui-answer ui-answer-${safeState} ${className}`.trim();

  const content = (
    <>
      <span className="ui-answer-letter" aria-hidden="true">
        {letter}
      </span>
      <span className="ui-answer-text">{children}</span>
      <span className="ui-answer-mark" aria-hidden="true">
        {safeState === "right" ? (
          <CheckCircle2 size={26} strokeWidth={2.6} />
        ) : safeState === "wrong" ? (
          <XCircle size={26} strokeWidth={2.6} />
        ) : (
          <span className="ui-answer-radio" />
        )}
      </span>
      {STATE_TEXT[safeState] ? <span className="sr-only">{STATE_TEXT[safeState]}</span> : null}
    </>
  );

  if (!interactive) {
    return <div className={classes}>{content}</div>;
  }

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      disabled={isDisabled}
      aria-pressed={safeState === "chosen"}
      {...rest}
    >
      {content}
    </button>
  );
}
