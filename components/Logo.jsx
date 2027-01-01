import Link from "next/link";
import { GraduationCap } from "lucide-react";

export default function Logo({
  variant = "light",
  size = "md",
  href = "/",
  showTag = true,
}) {
  const content = (
    <>
      <span className="logo-mark" aria-hidden="true">
        <GraduationCap size={size === "sm" ? 21 : 26} strokeWidth={2.6} />
      </span>
      <span className="logo-text">
        <span className="logo-name">
          Edu<span className="quest">Quest</span>
        </span>
        {showTag ? <span className="logo-tag">Learn by Adventure</span> : null}
      </span>
    </>
  );

  const className = `logo logo-${variant} logo-${size}`;

  if (!href) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Link href={href} className={className} aria-label="EduQuest home">
      {content}
    </Link>
  );
}
