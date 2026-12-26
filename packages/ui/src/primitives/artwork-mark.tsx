import type { CSSProperties, HTMLAttributes } from "react";
import type { ProductArtwork } from "../product-marks/apps";
import { appColor } from "../product-marks/integrations";

/** Bundled artwork in a box the caller sizes. One-colour marks take the text colour, and so does a logo too dark to see on a dark page. A logo that is only a word shows its first letter when small. */
export function ArtworkMark({ art, style, ...props }: { art: ProductArtwork } & HTMLAttributes<HTMLSpanElement>) {
  const box: CSSProperties = { flex: "0 0 auto", display: "inline-grid", placeItems: "center", verticalAlign: "middle", ...style };
  // The package loader can retain literal SVG attribute quotes in a data URL.
  const mask = `url("${art.src.replaceAll('"', "%22")}") center / contain no-repeat`;
  if (art.mono) Object.assign(box, { mask, WebkitMask: mask, backgroundColor: "currentColor" });
  const picture = !art.mono && <img src={art.src} alt="" draggable={false}
    style={{ gridArea: "1 / 1", width: "100%", height: "100%", objectFit: "contain", display: "block", borderRadius: art.plate }} />;
  // On a dark page the logo's own shape, in the text colour, covers its picture.
  const ink = art.inkOnDark && <span aria-hidden style={{
    gridArea: "1 / 1", width: "100%", height: "100%", mask, WebkitMask: mask, backgroundColor: "light-dark(transparent, currentColor)",
  }} />;
  if (art.wordmark) {
    const color = appColor(art.id);
    return (
      <span {...props} {...color} className={`tangle-wordmark ${props.className ?? ""}`} style={{ ...color.style, ...box, placeItems: "stretch" }}
        data-letter={art.label[0]} data-product-mark={art.id}>
        <span>{picture}</span>
      </span>
    );
  }
  return <span {...props} style={box} data-product-mark={art.id}>{picture}{ink}</span>;
}
