import type { CSSProperties } from "react";
import { productArtwork, type ProductArtwork } from "../product-marks/registry";

export interface ProductMarkProps {
  /** A catalog id or display name, such as "claude-code" or "Google Drive". */
  name: string;
  size?: number | string;
  /** Artwork supplied by a product when its name is outside the shared catalog. */
  fallbackSrc?: string;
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

/** The product's artwork, or a theme-coloured monogram for an unknown product. */
export function ProductMark({ name, size = 20, decorative, className, fallbackSrc }: ProductMarkProps) {
  const art = artworkByName.get(keyOf(name));
  const label = art?.label ?? (name.trim() || "Unknown product");
  const style: CSSProperties = {
    width: size, height: size, flex: "0 0 auto", display: "inline-grid", placeItems: "center",
    verticalAlign: "middle",
  };
  if (art?.mono) {
    // The package loader can retain literal SVG attribute quotes in a data URL.
    const mask = `url("${art.src.replaceAll('"', "%22")}") center / contain no-repeat`;
    Object.assign(style, { mask, WebkitMask: mask, backgroundColor: "currentColor" });
  } else if (!art && !fallbackSrc) {
    Object.assign(style, {
      borderRadius: "22%", backgroundColor: "color-mix(in srgb, currentColor 12%, transparent)",
      fontSize: typeof size === "number" ? size * 0.52 : `calc(${size} * .52)`, fontWeight: 650, lineHeight: 1,
    });
  }
  const initials = label.split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();
  return (
    <span className={className} style={style} role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
      data-product-mark={art?.id ?? "fallback"}>
      {art ? !art.mono && <img src={art.src} width={size} height={size} alt="" draggable={false}
        style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} /> : fallbackSrc ? <img src={fallbackSrc} width={size} height={size} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : initials}
    </span>
  );
}
