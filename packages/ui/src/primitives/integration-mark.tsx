import { useState, type ReactNode } from "react";
import { appColor, integrationArtwork } from "../product-marks/integrations";
import { ArtworkMark } from "./artwork-mark";

export interface IntegrationMarkProps {
  /** The provider id, such as "google-drive". */
  id: string;
  /** A picture the host already has. It is tried before the shared list. */
  src?: string | null;
  /** Holds the place until a remote picture has loaded, and stays when there is none. */
  fallback: ReactNode;
  /** Sizes bundled artwork. */
  className?: string;
  /** Sizes a remote picture, which may need a light plate. Defaults to className. */
  imageClassName?: string;
}

/** An integration's logo, beside text that already names it. It is a block, like an image under a CSS reset. */
export function IntegrationMark({ id, src, fallback, className, imageClassName = className }: IntegrationMarkProps) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const [loaded, setLoaded] = useState<string>();
  const { mark, urls } = integrationArtwork(id);
  const url = [...(src ? [src] : []), ...urls].find((candidate) => !failed.includes(candidate));
  if (mark?.wordmark && !url) return (
    <span {...appColor(id)} className={`tangle-wordmark ${className ?? ""}`} data-letter={mark.label[0]} aria-hidden>
      <span><ArtworkMark art={mark} style={{ width: "100%", height: "100%" }} /></span>
    </span>
  );
  if (mark && !url) return <ArtworkMark art={mark} className={className} style={{ display: "grid" }} aria-hidden />;
  if (!url) return fallback;
  const shown = loaded === url;
  return (
    <span style={{ position: "relative", display: "flex", flex: "0 0 auto" }}>
      {!shown && fallback}
      <img key={url} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" draggable={false}
        className={imageClassName}
        // Over the fallback until it loads. A lazy picture that is not displayed would never load.
        style={shown ? undefined : { position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }}
        onLoad={() => setLoaded(url)} onError={() => setFailed((list) => [...list, url])}
        // A server-rendered picture can load before React listens.
        ref={(node) => { if (node?.complete && node.naturalWidth) setLoaded(url); }} />
    </span>
  );
}
