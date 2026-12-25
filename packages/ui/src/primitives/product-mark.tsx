import { useState, type CSSProperties } from "react";
import { productArtwork, type ProductArtwork } from "../product-marks/registry";
import { Identicon } from "./identicon";

export interface ProductMarkProps {
  /** A catalog id or display name, such as "claude-code" or "Google Drive". */
  name: string;
  /** Stable identity for artwork outside the catalog. Defaults to name. */
  seed?: string;
  /** A catalog product can have a different id from the agent record or display name. */
  productId?: string;
  /** Host artwork, when available. A failed image falls through to the catalog. */
  src?: string;
  size?: number | string;
  /** Use alongside visible text that already names this product. */
  decorative?: boolean;
  className?: string;
}

const keyOf = (name: string) => name.trim().toLowerCase().replace(/[\s._-]+/g, "");

const artworkByName = new Map<string, ProductArtwork>();
for (const art of productArtwork) {
  artworkByName.set(keyOf(art.id), art);
  artworkByName.set(keyOf(art.label), art);
}
const aliases: Record<string, string> = {
  claude: "claude-code", claudecodecli: "claude-code", openaicodex: "codex", codexcli: "codex",
  prime: "prime-agent", primeintellect: "prime-agent", factory: "factory-droids", droid: "factory-droids",
  hermesagent: "hermes", agentclientprotocol: "acp", grokcli: "grok", sourcegraphamp: "amp",
  deepseekai: "deepseek", moonshotai: "moonshot", kimi: "moonshot", mistralai: "mistral",
  metallama: "meta", llama: "meta", glm: "zai", ph0ny: "phony", kuaishou: "kling",
  awsbedrock: "bedrock", vertexai: "vertex", huggingfacehub: "huggingface",
  openaistream: "openai", twitter: "x", gdrive: "google-drive",
};
for (const [alias, id] of Object.entries(aliases)) {
  const art = artworkByName.get(keyOf(id));
  if (art) artworkByName.set(alias, art);
}

/** The canonical id for a known catalog name. */
export function productMarkId(name: string): string | undefined {
  return artworkByName.get(keyOf(name))?.id;
}

/** The name a known product goes by, such as "OpenAI" for "openai", or the name given. */
export function productMarkLabel(name: string): string {
  return artworkByName.get(keyOf(name))?.label ?? name;
}

const makerFamilies: ReadonlyArray<[RegExp, string]> = [
  [/^(?:chatgpt|gpt|o[1345]|dall-e|whisper|text-embedding)/, "openai"],
  [/^claude/, "anthropic"], [/^(?:gemini|gemma|imagen|veo|lyria)/, "google"],
  [/^grok/, "xai"], [/^(?:glm|z-ai)/, "zai"], [/^(?:kimi|moonshot)/, "moonshot"],
  [/^deepseek/, "deepseek"], [/^(?:mistral|mixtral|codestral|pixtral|ministral|voxtral|magistral)/, "mistral"],
  [/^llama/, "meta"], [/^qwen/, "qwen"], [/^phi(?:\d|\b)/, "microsoft"],
  [/^(?:command-r|c4ai)/, "cohere"], [/^jamba/, "ai21"], [/^sonar/, "perplexity"],
  [/^(?:seedance|latentsync|doubao)/, "bytedance"], [/^ltx/, "lightricks"],
  [/^kling/, "kling"], [/^stable-diffusion|^sdxl/, "stability"], [/^flux/, "black-forest-labs"],
];

/** Resolve a model's lab for display, including ids qualified by a hosting service. */
export function modelMaker(model: string): string {
  const segments = model.trim().toLowerCase().split("/");
  const family = segments.at(-1) ?? "";
  const inferred = makerFamilies.find(([pattern]) => pattern.test(family));
  if (inferred) return inferred[1];
  for (const segment of segments.reverse()) {
    const art = artworkByName.get(keyOf(segment));
    if (art?.category === "maker") return art.id;
  }
  return model;
}

/** The product's artwork, or a seeded creature for an unknown product. */
export function ProductMark({ name, seed, productId, src, size = 20, decorative, className }: ProductMarkProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const displayName = name.trim().replace(/^via\s+/i, "");
  const art = artworkByName.get(keyOf(productId ?? "")) ?? artworkByName.get(keyOf(seed ?? ""))
    ?? artworkByName.get(keyOf(displayName));
  const label = art?.label ?? (name.trim() || "Unknown product");
  // A creature includes its own inset. A logo plate can let it fill the box
  // while keeping the regular inset for catalog artwork.
  const boxSize = art ? size : `var(--product-mark-picture-size, ${typeof size === "number" ? size + "px" : size})`;
  const style: CSSProperties = {
    width: boxSize, height: boxSize, flex: "0 0 auto", display: "inline-grid", placeItems: "center",
    verticalAlign: "middle",
  };
  if (src && src !== failedSrc) {
    return <img className={className} src={src} width={size} height={size}
      alt={decorative ? "" : label} draggable={false} onError={() => setFailedSrc(src)}
      ref={node => { if (node?.complete && !node.naturalWidth) setFailedSrc(src); }}
      style={{ width: size, height: size, objectFit: "contain" }} />;
  }
  if (art?.mono) {
    // The package loader can retain literal SVG attribute quotes in a data URL.
    const mask = `url("${art.src.replaceAll('"', "%22")}") center / contain no-repeat`;
    Object.assign(style, { mask, WebkitMask: mask, backgroundColor: "currentColor" });
  }
  return (
    <span className={className} style={style} role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
      data-product-mark={art?.id ?? "fallback"} data-plate={art?.plate && ""}>
      {art ? !art.mono && <img src={art.src} width={size} height={size} alt="" draggable={false}
        style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", borderRadius: art.plate }} /> : <Identicon seed={seed || displayName} size="100%" />}
    </span>
  );
}
