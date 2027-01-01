import Link from "next/link";
import Art from "./Art";

/**
 * Logo — art-driven EduQuest lockup (asset: logoBanner).
 * Sizes: sm · md · lg. Pass href={null} to render without a link.
 */
export default function Logo({ href = "/", size = "md", className = "", alt }) {
  const content = (
    <span className={`ui-logo ui-logo-${size} ${className}`.trim()}>
      <Art
        name="logoBanner"
        fit="contain"
        alt={alt ?? "EduQuest — Learn by Adventure"}
        sizes="(max-width: 768px) 180px, 320px"
      />
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="ui-logo-link" aria-label="EduQuest home">
      {content}
    </Link>
  );
}
