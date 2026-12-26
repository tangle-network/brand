import { createFileTreeIconResolver, getBuiltInSpriteSheet } from "@pierre/trees";
import { cn } from "../../lib/utils";

/** The set has no mark for a PDF. This one stands on the set's grid: a sheet with a folded corner, and its name cut out of a band. */
const PDF = `<svg aria-hidden="true" width="0" height="0"><symbol id="tangle-file-pdf" viewBox="0 0 16 16" fill="var(--tone-orange-icon)"><path opacity=".4" d="M4.5 1H8v3a3 3 0 0 0 3 3h3v6.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5v-10A2.5 2.5 0 0 1 4.5 1Z"/><path d="M9.5 1 14 5.5V6h-3a2 2 0 0 1-2-2V1Z"/><path fill-rule="evenodd" d="M2 7h11a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM2 8h3v1h-3zM2 9h1v1h-1zM4 9h1v1h-1zM2 10h3v1h-3zM2 11h1v1h-1zM2 12h1v1h-1zM6 8h2v1h-2zM6 9h1v1h-1zM8 9h1v1h-1zM6 10h1v1h-1zM8 10h1v1h-1zM6 11h1v1h-1zM8 11h1v1h-1zM6 12h2v1h-2zM10 8h3v1h-3zM10 9h1v1h-1zM10 10h2v1h-2zM10 11h1v1h-1zM10 12h1v1h-1z"/></symbol></svg>`;
/** Nor for a film or a sound: a frame with a play mark, and a wave. */
const FILM = `<symbol id="tangle-file-film" viewBox="0 0 16 16" fill="var(--tone-pink-icon)"><rect opacity=".4" x="1" y="2.5" width="14" height="11" rx="2"/><path d="M6.2 5.6v4.8a.6.6 0 0 0 .92.5l3.75-2.4a.6.6 0 0 0 0-1L7.12 5.1a.6.6 0 0 0-.92.5z"/></symbol><symbol id="tangle-file-sound" viewBox="0 0 16 16" fill="var(--tone-pink-icon)"><path opacity=".4" d="M1 6.5h1.6v3H1zM13.4 6.5H15v3h-1.6z"/><path d="M4.1 4.5h1.6v7H4.1zM7.2 2h1.6v12H7.2zM10.3 5h1.6v6h-1.6z"/></symbol>`;
// The tree takes the first drawing of a sheet, so all marks are in one.
const MARKS = PDF.replace("</svg>", FILM + "</svg>");
const every = (mark: string, kinds: string) => Object.fromEntries(kinds.split(" ").map(kind => [kind, mark]));
/** One mark for a kind of file, the same in the tree, the tabs, a review and the finder. */
export const fileIcons = { set: "complete", colored: true, spriteSheet: MARKS, byFileExtension: { pdf: "tangle-file-pdf", ...every("tangle-file-film", "mp4 webm mov m4v mkv avi ogv"), ...every("tangle-file-sound", "mp3 wav m4a ogg flac aac opus") } } as const;
const icons = createFileTreeIconResolver(fileIcons);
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
  holder.innerHTML = getBuiltInSpriteSheet("complete") + MARKS;
  document.body.append(holder);
}

export function FileIcon({ path, size = 16 }: { path: string; size?: number }) {
  const { name, token, viewBox = "0 0 16 16" } = icons.resolveIcon("file-tree-icon-file", path);
  return <svg ref={sheet} aria-hidden width={size} height={size} viewBox={viewBox} className="shrink-0" style={{ color: tones.get(token ?? "") ?? "hsl(var(--muted-foreground))" }}><use href={`#${name}`} /></svg>;
}

/** A long name keeps its start and its end, because the end tells two files apart. The start always has room for its first letter and the dots. */
export function FileName({ path, folder }: { path: string; folder?: boolean }) {
  const at = path.lastIndexOf("/") + 1, name = path.slice(at), cut = name.length < 18 ? name.length : name.length - 11;
  return <span className="flex min-w-0 items-baseline gap-2" title={path}>
    <span className="flex min-w-0"><span className={cn("overflow-hidden text-ellipsis whitespace-pre", cut < name.length && "min-w-[1.6em]")}>{name.slice(0, cut)}</span>{cut < name.length && <span className="shrink-0 whitespace-pre">{name.slice(cut)}</span>}</span>
    {folder && at > 0 && <span className="min-w-0 shrink-[9999] truncate text-muted-foreground">{path.slice(0, at - 1)}</span>}
  </span>;
}
