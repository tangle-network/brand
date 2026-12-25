import type { CSSProperties, HTMLAttributes } from "react";
import type { ProductArtwork } from "../product-marks/apps";
import { appColor } from "../product-marks/integrations";

/** Bundled artwork in a box the caller sizes. One-colour marks take the text colour. A logo that is only a word shows its first letter when small. */
export function ArtworkMark({ art, style, ...props }: { art: ProductArtwork } & HTMLAttributes<HTMLSpanElement>) {
  const box: CSSProperties = { flex: "0 0 auto", display: "inline-grid", placeItems: "center", verticalAlign: "middle", ...style };
  if (art.mono) {
    // The package loader can retain literal SVG attribute quotes in a data URL.
    const mask = `url("${art.src.replaceAll('"', "%22")}") center / contain no-repeat`;
    Object.assign(box, { mask, WebkitMask: mask, backgroundColor: "currentColor" });
  }
  const picture = !art.mono && <img src={art.src} alt="" draggable={false}
    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", borderRadius: art.plate }} />;
  if (art.wordmark) {
    const color = appColor(art.id);
    return (
      <span {...props} {...color} className={`tangle-wordmark ${props.className ?? ""}`} style={{ ...color.style, ...box, placeItems: "stretch" }}
        data-letter={art.label[0]} data-product-mark={art.id}>
        <span>{picture}</span>
      </span>
    );
  }
  return <span {...props} style={box} data-product-mark={art.id}>{picture}</span>;
}
