import { getAvatar } from "@/lib/games";

export default function Avatar({ avatar = "fox", size = "md", className = "" }) {
  const data = getAvatar(avatar);
  return (
    <span
      className={`avatar avatar-${size} ${className}`}
      style={{ backgroundColor: data.color }}
      role="img"
      aria-label={`${data.label} avatar`}
    >
      <span aria-hidden="true">{data.emoji}</span>
    </span>
  );
}
