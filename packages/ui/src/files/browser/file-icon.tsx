import { createFileTreeIconResolver, getBuiltInSpriteSheet } from "@pierre/trees";

/** One mark for a kind of file, the same in the tree, the tabs, a review and the finder. */
const icons = createFileTreeIconResolver({ set: "complete", colored: true });
const SHEET = "tangle-file-icons";
const TONES: Record<string, string> = {
  blue: "typescript python docker css c cpp go vscode", orange: "npm git json html rust swift zip svg javascript babel", teal: "typescript-test javascript-test markdown bash table react tailwind graphql terraform", violet: "vite astro wasm database elixir",
  pink: "yml ruby image sass",
};
const tones = new Map(Object.entries(TONES).flatMap(([tone, tokens]) => tokens.split(" ").map(token => [token, `var(--tone-${tone}-icon)`] as const)));
/** The tree draws in its own root and takes its colours as variables. */
export const treeTones = Object.fromEntries([...tones].map(([token, colour]) => [`--trees-file-icon-color-${token}`, colour]));

function sheet() {
  if (typeof document === "undefined" || document.getElementById(SHEET)) return;
  const holder = document.createElement("div");
  holder.id = SHEET;
  holder.hidden = true;
  holder.innerHTML = getBuiltInSpriteSheet("complete");
  document.body.append(holder);
}

export function FileIcon({ path, size = 16 }: { path: string; size?: number }) {
  const { name, token, viewBox = "0 0 16 16" } = icons.resolveIcon("file-tree-icon-file", path);
  return <svg ref={sheet} aria-hidden width={size} height={size} viewBox={viewBox} className="shrink-0" style={{ color: tones.get(token ?? "") ?? "hsl(var(--muted-foreground))" }}><use href={`#${name}`} /></svg>;
}

/** A long name keeps its start and its end, because the end tells two files apart. */
export function FileName({ path, folder }: { path: string; folder?: boolean }) {
  const at = path.lastIndexOf("/") + 1, name = path.slice(at), cut = name.length < 18 ? name.length : name.length - 11;
  return <span className="flex min-w-0 items-baseline gap-2" title={path}>
    <span className="flex min-w-0"><span className="overflow-hidden text-ellipsis whitespace-pre">{name.slice(0, cut)}</span>{cut < name.length && <span className="shrink-0 whitespace-pre">{name.slice(cut)}</span>}</span>
    {folder && at > 0 && <span className="min-w-0 shrink-[9999] truncate text-muted-foreground">{path.slice(0, at - 1)}</span>}
  </span>;
}
