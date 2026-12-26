import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../lib/utils";
import { FileIcon } from "./file-icon";
import { FileName } from "../file-name";
import { LONG } from "./readers";
import { OpenBytes, type FileEntry, type FileHit as Hit, type FileSource } from "./source";

/** How well a path matches letters typed in order. Lower is better, and undefined does not match. The file's own name counts most. */
export function matchPath(path: string, words: string): number | undefined {
  const low = path.toLowerCase(), name = low.lastIndexOf("/") + 1, needle = words.toLowerCase().replace(/\s+/g, "");
  if (!needle) return path.length;
  const whole = low.indexOf(needle, name);
  if (whole >= 0) return (whole - name) + (low.length - name) / 100 + low.length / 1000;
  const inside = low.indexOf(needle);
  if (inside >= 0) return 50 + low.length / 100;
  let at = -1, gaps = 0;
  for (const letter of needle) {
    const next = low.indexOf(letter, at + 1);
    if (next < 0) return undefined;
    if (at >= 0 && next !== at + 1) gaps += /[/._-]/.test(low[next - 1] ?? "") ? 1 : 3;
    at = next;
  }
  return 100 + gaps + low.length / 100;
}

/** One box for a file's name, words inside files, and a line: `store:120`. */
export function Finder({ entries, source, recent, active, onOpen, onClose }: {
  entries: readonly FileEntry[]; source: FileSource; recent: readonly string[]; active?: string;
  onOpen: (path: string, to?: { line?: number; words?: string }) => void; onClose: () => void;
}) {
  const [typed, setTyped] = useState(""), [at, setAt] = useState(0), [inside, setInside] = useState<{ of: string; hits: Hit[]; done: boolean }>({ of: "", hits: [], done: true });
  const [, words = "", line] = /^(.*?)(?::(\d+))?$/.exec(typed.trim()) ?? [];
  const files = useMemo<Hit[]>(() => {
    if (!words) return line ? active ? [{ path: active, line: Number(line) }] : [] : recent.map(path => ({ path }));
    const found: { path: string; score: number }[] = [];
    for (const { path } of entries) { const score = path.endsWith("/") ? undefined : matchPath(path, words); if (score !== undefined) found.push({ path, score }); }
    return found.sort((a, b) => a.score - b.score).slice(0, 30).map(({ path }) => ({ path, line: line ? Number(line) : undefined }));
  }, [entries, words, line, active, recent]);
  useEffect(() => {
    setAt(0);
    if (words.length < 3 || line || source.search === false) { setInside({ of: words, hits: [], done: true }); return; }
    const stop = new AbortController(), needle = words.toLowerCase();
    setInside({ of: words, hits: [], done: false });
    const wait = setTimeout(async () => {
      if (source.search) {
        await source.search(words, { signal: stop.signal, tell: hits => { if (!stop.signal.aborted) setInside(now => ({ ...now, hits: [...now.hits, ...hits].slice(0, 60) })); } }).catch(() => undefined);
        if (!stop.signal.aborted) setInside(now => ({ ...now, done: true }));
        return;
      }
      const hits: Hit[] = [], queue = entries.filter(entry => !entry.path.endsWith("/") && (entry.size ?? 0) <= LONG && !/\.(png|jpe?g|webp|gif|mp4|webm|zip|gz|woff2?|pdf|ico)$/i.test(entry.path)).slice(0, 3000);
      const work = async () => {
        for (let next = queue.shift(); next && !stop.signal.aborted && hits.length < 60; next = queue.shift()) {
          const text = await OpenBytes.open(source, next.path).then(file => file.text()).catch(() => "");
          const low = text.toLowerCase();
          for (let found = low.indexOf(needle), n = 0; found >= 0 && n < 3; found = low.indexOf(needle, found + needle.length), n++) {
            const from = text.lastIndexOf("\n", found) + 1, to = text.indexOf("\n", found);
            hits.push({ path: next.path, line: text.slice(0, found).split("\n").length, text: text.slice(Math.max(from, found - 40), to < 0 ? undefined : Math.min(to, found + 160)).trim() });
          }
        }
      };
      await Promise.all(Array.from({ length: 6 }, work));
      if (!stop.signal.aborted) setInside({ of: words, hits, done: true });
    }, 180);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [entries, source, words, line]);
  const rows = [...files, ...inside.hits], chosen = rows[Math.min(at, rows.length - 1)];
  const go = (hit?: Hit) => { if (hit) { onClose(); onOpen(hit.path, { line: hit.line, words: hit.text ? words : undefined }); } };
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }, [at]);
  const one = (hit: Hit, i: number) => <div key={i} id={`files-hit-${i}`} role="option" aria-selected={i === at} onMouseMove={() => { if (i !== at) setAt(i); }} onClick={() => go(hit)}
    className={cn("flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 py-1 pointer-coarse:min-h-11", i === at && "bg-[var(--ix-sel-bg)]")}>
    <FileIcon path={hit.path} />
    <span className="grid min-w-0 flex-1"><FileName path={hit.path} folder />{hit.text && <span className="truncate text-muted-foreground">{hit.line && `${hit.line}: `}{bold(hit.text, words)}</span>}</span>
    {hit.line && !hit.text && <span className="shrink-0 text-muted-foreground tabular-nums">Line {hit.line.toLocaleString()}</span>}
  </div>;
  return <div className="absolute inset-0 z-20 flex justify-center p-3 pt-12" onPointerDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div role="dialog" aria-label="Find a file" className="flex h-fit max-h-full w-full max-w-2xl flex-col rounded-[14px] border border-border bg-popover text-popover-foreground shadow-[var(--chat-shadow)]"
      onKeyDown={event => {
        const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (by) { event.preventDefault(); setAt((at + by + rows.length) % Math.max(1, rows.length)); }
        else if (event.key === "Enter") { event.preventDefault(); go(chosen); }
        else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
      }}>
      <input autoFocus role="combobox" aria-expanded aria-controls="files-hits" aria-activedescendant={chosen ? `files-hit-${Math.min(at, rows.length - 1)}` : undefined} aria-label="Find a file, words inside files, or a line" placeholder={source.search === false ? "File name" : "File name, words inside files, or :line"} value={typed} onChange={event => setTyped(event.target.value)}
        className="h-12 shrink-0 bg-transparent px-4 text-[length:var(--type-secondary,15px)] outline-hidden placeholder:text-muted-foreground" />
      <div ref={list} id="files-hits" role="listbox" aria-label="Files" className="min-h-0 overflow-auto border-t border-border p-1.5 empty:hidden">
        {files.map(one)}
        {inside.hits.length > 0 && <div role="presentation" className="px-2 pt-3 pb-1 text-muted-foreground">Inside files</div>}
        {inside.hits.map((hit, i) => one(hit, i + files.length))}
        {!rows.length && typed && <p role="status" className="px-2 py-2 text-muted-foreground">{inside.done ? "Nothing matches." : "Looking inside files"}</p>}
      </div>
    </div>
  </div>;
}

function bold(text: string, words: string) {
  const at = text.toLowerCase().indexOf(words.toLowerCase());
  return at < 0 ? text : <>{text.slice(0, at)}<mark className="bg-transparent font-semibold text-foreground">{text.slice(at, at + words.length)}</mark>{text.slice(at + words.length)}</>;
}
