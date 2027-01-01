import Image from "next/image";
import { getArt } from "@/lib/art";

/**
 * Art — the only way illustrations enter the UI.
 *
 *   <Art name="loginScene" fill sizes="100vw" />
 *   <Art name="boyExplorer" fit="contain" className="hero-boy" />
 *
 * While an asset's status is "placeholder" it renders the labelled placeholder
 * from public/art/placeholders/. Once the generated file is dropped into
 * public/art/ and marked ready in lib/art.js, the same call renders the real
 * illustration through next/image.
 */
export default function Art({
  name,
  className = "",
  sizes = "100vw",
  preload = false,
  fit = "cover",
  fill = false,
  alt,
  imgClassName = "",
}) {
  const asset = getArt(name);
  if (!asset) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[Art] Unknown art asset "${name}". Add it to lib/art.js.`);
    }
    return null;
  }

  const ready = asset.status === "ready";
  const classes = [
    "ui-art",
    fill ? "ui-art-fill" : "",
    `ui-art-${fit}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const label = alt ?? asset.alt;
  const imageClass = `ui-art-img ${imgClassName}`.trim();

  return (
    <span
      className={classes}
      data-art={asset.id}
      data-art-status={ready ? "ready" : "placeholder"}
    >
      {ready ? (
        <Image
          src={asset.file}
          alt={label || ""}
          fill
          sizes={sizes}
          preload={preload}
          className={imageClass}
        />
      ) : (
        // Labelled stand-in — plain <img> so the placeholder text stays crisp.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={asset.placeholder}
          alt={label || ""}
          className={imageClass}
          draggable="false"
          decoding="async"
        />
      )}
    </span>
  );
}
