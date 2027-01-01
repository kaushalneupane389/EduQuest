/**
 * ParchmentPanel — warm paper panel for quiz questions and gentle messages.
 * Tones: parchment (default) · paper   Padding: none · sm · md · lg
 */
export default function ParchmentPanel({
  children,
  tone = "parchment",
  padding = "md",
  as: Tag = "section",
  className = "",
  ...rest
}) {
  return (
    <Tag
      className={`ui-parchment ui-parchment-${tone} ui-parchment-pad-${padding} ${className}`
        .replace(/\s+/g, " ")
        .trim()}
      {...rest}
    >
      {children}
    </Tag>
  );
}
