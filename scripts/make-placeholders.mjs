/**
 * Generates the labelled placeholder illustrations in public/art/placeholders/.
 * Run with: node scripts/make-placeholders.mjs
 *
 * These are intentionally plain, text-labelled stand-ins. They are NOT art:
 * replace them by dropping the generated files into public/art/<id>.webp and
 * marking the asset "ready" in lib/art.js.
 */
import fs from "node:fs";
import path from "node:path";
import { ART_ASSETS } from "../lib/art.js";

const OUT_DIR = path.join(process.cwd(), "public", "art", "placeholders");
fs.mkdirSync(OUT_DIR, { recursive: true });

const TRANSPARENT_GROUPS = new Set(["character", "brand", "prop", "avatar"]);

const GROUP_COLORS = {
  scene: "#2f7bf0",
  character: "#1fa94a",
  brand: "#5b3fc4",
  map: "#1fa94a",
  background: "#5b6b8c",
  card: "#2f7bf0",
  prop: "#d99a12",
  avatar: "#8a5229",
};

const GROUP_LABELS = {
  scene: "SCENE",
  character: "CHARACTER CUT-OUT",
  brand: "LOGO",
  map: "LEVEL MAP",
  background: "BACKGROUND",
  card: "GAME CARD ART",
  prop: "PROP",
  avatar: "AVATAR",
};

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Shrink a font size until the estimated text width fits inside maxWidth.
// factor ≈ average glyph width / font-size (Verdana bold mixed case ≈ 0.62).
function fitSize(text, maxWidth, preferred, factor) {
  const est = text.length * preferred * factor;
  if (est <= maxWidth) return preferred;
  return Math.max(7, Math.floor(maxWidth / (text.length * factor)));
}

function svgFor(asset) {
  const { width: w, height: h, title, id, group } = asset;
  const accent = GROUP_COLORS[group] || "#2f7bf0";
  const transparent = TRANSPARENT_GROUPS.has(group);
  const unit = w / 40; // base font unit
  const isSquare = w === h;
  const pad = Math.round(w * 0.035);
  const hatchId = `hatch-${id}`;
  const textMax = w - pad * 3;

  const tagText = `PLACEHOLDER · ${GROUP_LABELS[group] || "ART"}`;
  const metaText = `${id}.webp · ${w}×${h}`;
  const footerText = "Awaiting generated art · see docs/ART_ASSETS.md";

  const baseTitle = isSquare ? Math.round(w / 10) : Math.round(Math.min(w / 26, h / 12));
  const titleSize = fitSize(title, textMax, baseTitle, 0.62);
  const baseMeta = Math.round(baseTitle * 0.42);
  const metaSize = fitSize(metaText, textMax, baseMeta, 0.62);
  // Uppercase tag plus 0.08em letter-spacing ≈ 0.8 × font-size per glyph.
  const baseTag = Math.round(baseTitle * 0.34);
  const tagSize = fitSize(tagText, textMax, baseTag, 0.8);
  const tagW = Math.round(tagText.length * tagSize * 0.8 + tagSize * 1.2);
  const tagH = Math.round(tagSize * 1.9);

  const cx = w / 2;
  const cy = h / 2;
  const titleY = isSquare ? cy + titleSize * 0.15 : cy - metaSize * 0.2;
  const metaY = titleY + metaSize * 1.7;
  const footerSize = fitSize(footerText, textMax, Math.max(10, Math.round(tagSize * 0.78)), 0.62);

  const background = transparent
    ? ""
    : `<rect width="${w}" height="${h}" fill="#eef1f8"/>
  <rect width="${w}" height="${h}" fill="url(#${hatchId})"/>`;

  const border = `<rect x="${pad / 2}" y="${pad / 2}" width="${w - pad}" height="${h - pad}" rx="${Math.round(w * 0.02)}" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="${Math.max(2, Math.round(w / 300))}" stroke-dasharray="${Math.round(w / 34)} ${Math.round(w / 55)}"/>`;

  const tagX = cx - tagW / 2;
  const tagY = isSquare ? pad * 0.9 : pad * 0.8;
  const footer = isSquare
    ? ""
    : `<text x="${cx}" y="${h - pad * 0.75}" text-anchor="middle" font-family="Verdana, Segoe UI, sans-serif" font-size="${footerSize}" font-weight="600" fill="#5c5b82" fill-opacity="0.85">${esc(footerText)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Placeholder for ${esc(title)} (${w} by ${h})">
  <defs>
    <pattern id="${hatchId}" width="${Math.round(w / 28)}" height="${Math.round(w / 28)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="${Math.round(w / 28)}" stroke="#c9d2e6" stroke-width="${Math.max(1, Math.round(w / 600))}"/>
    </pattern>
  </defs>
  ${background}
  ${border}
  <rect x="${tagX}" y="${tagY}" width="${tagW}" height="${tagH}" rx="${tagH / 2}" fill="${accent}"/>
  <text x="${cx}" y="${tagY + tagH * 0.68}" text-anchor="middle" font-family="Verdana, Segoe UI, sans-serif" font-size="${tagSize}" font-weight="700" letter-spacing="${Math.max(0.5, tagSize * 0.08)}" fill="#ffffff">${esc(tagText)}</text>
  <text x="${cx}" y="${titleY}" text-anchor="middle" font-family="Verdana, Segoe UI, sans-serif" font-size="${titleSize}" font-weight="700" fill="#191850">${esc(title)}</text>
  <text x="${cx}" y="${metaY}" text-anchor="middle" font-family="Verdana, Segoe UI, sans-serif" font-size="${metaSize}" font-weight="600" fill="#4c4a7a">${esc(metaText)}</text>
  ${footer}
</svg>
`;
}

let count = 0;
for (const asset of ART_ASSETS) {
  fs.writeFileSync(path.join(OUT_DIR, `${asset.id}.svg`), svgFor(asset), "utf8");
  count += 1;
}
console.log(`Wrote ${count} placeholder illustrations to public/art/placeholders/`);
