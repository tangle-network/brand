import { FileError, memorySource, readHttp, type FileChange, type FileEntry, type FileEvent, type FileSource } from "./source";
import { zipFiles } from "./zip";

/** Real public files the stories read. `.storybook/fixtures/files` holds them; a page that carries its own files sets `window.__files`. */
type Packed = string | { b64: string };
interface Pack { files: Record<string, Packed>; versions?: Record<string, { date: string; files: Record<string, Packed | null> }> }
const encoder = new TextEncoder();
const unpack = (file: Packed) => typeof file === "string" ? encoder.encode(file) : Uint8Array.from(atob(file.b64), letter => letter.charCodeAt(0));

async function fixture(name: string, url: string): Promise<Uint8Array> {
  const carried = (window as { __files?: Record<string, string> }).__files?.[name];
  return carried ? Uint8Array.from(atob(carried), letter => letter.charCodeAt(0)) : new Uint8Array(await (await fetch(url)).arrayBuffer());
}
export async function packed(name: string): Promise<string> {
  const bytes = await fixture(name, `/fixtures/files/${name}`);
  if (bytes[0] !== 0x1f) return new TextDecoder().decode(bytes);
  return new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
const packs = new Map<string, Promise<Pack>>();
const load = (name: string) => { let pack = packs.get(name); if (!pack) packs.set(name, pack = packed(name).then(text => JSON.parse(text) as Pack)); return pack; };

const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((done, fail) => { const timer = setTimeout(done, ms); signal?.addEventListener("abort", () => { clearTimeout(timer); fail(signal.reason); }); });
const mark = (text: Uint8Array) => { let hash = 5381; for (const byte of text) hash = (hash * 33 ^ byte) >>> 0; return `${hash.toString(36)}-${text.length}`; };

/** This package's own public code, three of its releases to compare with, and a replay of that work arriving line by line. */
export function repositorySource(id = "repository"): FileSource & { replay: () => () => void; setOnline: (online: boolean) => void } {
  const now = new Map<string, Uint8Array>(), old = new Map<string, Uint8Array>(), releases = new Map<string, Map<string, Uint8Array | null>>();
  const listeners = new Set<(event: FileEvent) => void>();
  const tell = (event: FileEvent) => { for (const listen of listeners) listen(event); };
  const entry = (path: string): FileEntry => { const bytes = now.get(path)!, version = mark(bytes); old.set(`${path}@${version}`, bytes); return { path, size: bytes.length, version }; };
  let online = true;
  const ready = load("repository.pack").then(pack => {
    for (const [path, file] of Object.entries(pack.files)) now.set(path, unpack(file));
    for (const [version, { files }] of Object.entries(pack.versions ?? {})) releases.set(version, new Map(Object.entries(files).map(([path, file]) => [path, file === null ? null : unpack(file)])));
  });
  return {
    id,
    versions: [{ id: "v12.0.40", label: "Since 12.0.40" }, { id: "v12.0.30", label: "Since 12.0.30" }, { id: "v12.0.0", label: "Since 12.0.0" }],
    async list() { await ready; if (!online) throw new FileError("offline"); return [...now.keys()].map(entry); },
    async read(path, { from, to, version, signal }) {
      await ready;
      if (!online) { await wait(150, signal); throw new FileError("offline"); }
      const release = version === undefined ? undefined : releases.get(version);
      const bytes = version === undefined ? now.get(path) : release ? release.has(path) ? release.get(path) : now.get(path) : old.get(`${path}@${version}`);
      if (!bytes) throw new FileError("gone");
      return { bytes: bytes.subarray(from, to), size: bytes.length };
    },
    async changes(since) {
      await ready;
      const out: FileChange[] = [];
      for (const [path, before] of releases.get(since) ?? []) {
        const after = now.get(path);
        if (before && after && mark(before) === mark(after)) continue;
        out.push({ path, kind: !before ? "added" : !after ? "deleted" : "modified", ...countLines(before, after) });
      }
      return out.sort((a, b) => a.path.localeCompare(b.path));
    },
    watch(listen) { listeners.add(listen); return () => { listeners.delete(listen); }; },
    async write(path, text, { version }) {
      if (version && version !== mark(now.get(path) ?? new Uint8Array())) throw new FileError("conflict");
      now.set(path, encoder.encode(text));
      tell({ type: "changed", entries: [entry(path)] });
    },
    setOnline(value) { online = value; tell({ type: "connection", online }); },
    /** Puts back three files as they were in 12.0.0, then writes the real new version of each, a few lines at a time. */
    replay() {
      let stopped = false;
      void (async () => {
        await ready;
        const paths = ["src/chat/thinking.tsx", "src/chat/chat-container.tsx", "README.md"].filter(path => releases.get("v12.0.0")?.get(path));
        const goal = new Map(paths.map(path => [path, new TextDecoder().decode(now.get(path)).split("\n")]));
        for (const path of paths) now.set(path, releases.get("v12.0.0")!.get(path)!);
        tell({ type: "changed", entries: paths.map(entry) });
        for (const path of paths) {
          let lines = new TextDecoder().decode(now.get(path)).split("\n");
          const want = goal.get(path)!;
          for (let at = 0; at < want.length && !stopped; at++) {
            if (lines[at] === want[at]) continue;
            // A line that comes back later was pushed down by new ones; otherwise it was rewritten.
            const later = want.indexOf(lines[at]!, at);
            lines = later > at && later - at < 80 ? [...lines.slice(0, at), want[at]!, ...lines.slice(at)] : [...lines.slice(0, at), want[at]!, ...lines.slice(at + 1)];
            now.set(path, encoder.encode(lines.join("\n")));
            tell({ type: "changed", entries: [entry(path)] });
            tell({ type: "writing", path, line: at + 1 });
            await wait(90);
          }
          now.set(path, encoder.encode(want.join("\n")));
          tell({ type: "changed", entries: [entry(path)] });
          if (stopped) break;
        }
        tell({ type: "writing" });
      })();
      return () => { stopped = true; };
    },
  };
}

function countLines(before: Uint8Array | null | undefined, after: Uint8Array | undefined) {
  if ([before, after].some(bytes => bytes?.subarray(0, 8000).includes(0))) return {};
  const lines = (bytes?: Uint8Array | null) => bytes ? new TextDecoder().decode(bytes).split("\n") : [];
  const a = lines(before), b = lines(after), held = new Map<string, number>();
  for (const line of a) held.set(line, (held.get(line) ?? 0) + 1);
  let added = 0;
  for (const line of b) { const n = held.get(line) ?? 0; if (n) held.set(line, n - 1); else added++; }
  return { added, removed: [...held.values()].reduce((sum, n) => sum + n, 0) };
}

/** The same finished play as one JSON file, the way a post carries it, beside records and a table written from its own words. */
export function packSource(): FileSource {
  const files = load("play.pack").then(async pack => {
    const texts: Record<string, string> = {}, pictures: Record<string, string> = {}, records: Record<string, unknown>[] = [];
    for (const [path, file] of Object.entries(pack.files)) {
      if (typeof file === "string") { texts[path] = file; file.split("\n").forEach((words, line) => { if (words.trim()) records.push({ path, line: line + 1, letters: words.length, words: words.trim() }); }); }
      else if (/\.(?:png|jpe?g|webp)$/i.test(path)) pictures[path] = file.b64;
    }
    const step = (text: string) => ({ said: text });
    return memorySource("pack", {
      "the-world-warm.json": JSON.stringify({ what: "A finished play, whole.", how_to_unpack: "Write each entry of files to its path.", files: texts, ...(Object.keys(pictures).length && { pictures }), sessions: [{ agent: "Maker", model: "sample", steps: [step("The page reads its data from the file beside it.")] }], counts: { files: Object.keys(texts).length, pictures: Object.keys(pictures).length } }),
      "the-world-warm.zip": await zipFiles(memorySource("zip", Object.fromEntries(Object.entries(pack.files).map(([path, file]) => [path, unpack(file)])))),
      "records.jsonl": records.map(record => JSON.stringify(record)).join("\n"),
      "index.json": JSON.stringify({ id: 12345678901234567890n.toString(), made: { files: Object.entries(texts).map(([path, text]) => ({ path, letters: text.length, first: text.split("\n", 3) })) }, notes: null, finished: true }, null, 2),
    });
  });
  return { id: "pack", list: async options => (await files).list(options), read: async (path, options) => (await files).read(path, options) };
}

/** The files a finished play posted in public: a page, its data, its code and its notes. */
export function playSource(): FileSource {
  const files = load("play.pack").then(pack => memorySource("play", Object.fromEntries(Object.entries(pack.files).map(([path, file]) => [path, unpack(file)]))));
  return { id: "play", list: async options => (await files).list(options), read: async (path, options) => (await files).read(path, options) };
}
const DOCUMENTS = ["interview-notes.pdf", "summons-ao440.pdf", "wide-plot.pdf", "summons-ao440-page-1.png", "delivery-bell.wav", "ledger.xlsx"];
/** Documents, a picture, a sound, and a spreadsheet that can only be downloaded. */
export function documentsSource(): FileSource {
  const read = new Map<string, Promise<Uint8Array>>();
  return {
    id: "documents",
    list: async () => DOCUMENTS.map(path => ({ path })),
    async read(path, { from, to }) {
      if (!read.has(path)) read.set(path, fixture(path, `/fixtures/${path}`));
      const bytes = await read.get(path)!;
      return { bytes: bytes.subarray(from, to), size: bytes.length };
    },
  };
}

/** A paper of 400 pages and several megabytes, made here. `took` hears how much of it was read. */
export function longPaperSource(took: (bytes: number) => void): FileSource {
  const pages = 400, objects: string[] = [], at: number[] = [];
  const filler = `%${"x".repeat(12_000)}\n`;
  for (let page = 1; page <= pages; page++) {
    const text = page === 390 ? "The heron waits here" : "A long paper goes on";
    const words = `BT /F1 24 Tf 72 700 Td (Page ${page}) Tj 0 -40 Td (${text}) Tj ET\n${filler}`;
    objects.push(`<< /Length ${words.length} >>\nstream\n${words}endstream`);
  }
  const first = pages + 1, font = pages * 2 + 1, tree = font + 1, top = tree + 1;
  for (let page = 0; page < pages; page++) objects.push(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 612 792] /Contents ${page + 1} 0 R /Resources << /Font << /F1 ${font} 0 R >> >> >>`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Type /Pages /Count ${pages} /Kids [${Array.from({ length: pages }, (_, page) => `${first + page} 0 R`).join(" ")}] >>`, `<< /Type /Catalog /Pages ${tree} 0 R >>`);
  let file = "%PDF-1.4\n%\u0080\u0080\u0080\u0080\n";
  objects.forEach((object, index) => { at.push(file.length); file += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(place => `${String(place).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root ${top} 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  const bytes = Uint8Array.from(file, letter => letter.charCodeAt(0));
  return { id: "long-paper", list: async () => [{ path: "long-paper.pdf", size: bytes.length }], read: async (_path, { from, to }) => { took(Math.min(to, bytes.length) - from); return { bytes: bytes.slice(from, to), size: bytes.length }; } };
}

/** Linux 6.12: 86,680 files. The names are here; each file is read from GitHub when it is opened. */
export function linuxSource(): FileSource {
  return {
    id: "linux",
    async list() {
      let before = "";
      return (await packed("linux.pack")).split("\n").map(row => { const tab = row.indexOf("\t"); before = before.slice(0, Number(row.slice(0, tab))) + row.slice(tab + 1); return { path: before }; });
    },
    read: (path, options) => readHttp(`https://raw.githubusercontent.com/torvalds/linux/v6.12/${path.split("/").map(encodeURIComponent).join("/")}`, options),
  };
}

const MEGABYTE = 1 << 20, EVENTS = ["request", "retry", "upstream reset", "cache hit", "cache miss", "write", "checkpoint", "slow query"];
const made = new Map<number, Uint8Array>();
/** One megabyte of a server log. The same number always gives the same bytes, so the file never has to exist. */
function logBlock(index: number, lastBlock: number): Uint8Array {
  const held = made.get(index);
  if (held) return held;
  let seed = index * 2654435761 >>> 0 || 1;
  const next = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
  const lines: string[] = [];
  let size = 0;
  while (true) {
    const at = new Date(1_766_000_000_000 + index * 9_400_000 + lines.length * 900).toISOString();
    const event = index === lastBlock - 3 && lines.length === 4000 ? "disk is full, stopping" : EVENTS[next() % EVENTS.length];
    const line = `${at} ${next() % 9 ? "info " : "warn "} worker-${next() % 64} ${event} path=/v1/items/${next().toString(16)} ms=${next() % 4000}\n`;
    if (size + line.length > MEGABYTE - 200) break;
    lines.push(line);
    size += line.length;
  }
  lines.push(`${"-".repeat(MEGABYTE - size - 1)}\n`);
  const bytes = encoder.encode(lines.join(""));
  made.set(index, bytes);
  if (made.size > 8) made.delete(made.keys().next().value!);
  return bytes;
}
/** A log of one gigabyte. Its bytes are made for each range that is asked for. */
export function gigabyteSource(blocks = 1024): FileSource {
  const size = blocks * MEGABYTE;
  return {
    id: `gigabyte-${blocks}`,
    list: async () => [{ path: "server.log", size }],
    async read(_path, { from, to }) {
      to = Math.min(to, size);
      const out = new Uint8Array(Math.max(0, to - from));
      for (let at = from; at < to;) { const index = Math.floor(at / MEGABYTE), end = Math.min(to, (index + 1) * MEGABYTE); out.set(logBlock(index, blocks).subarray(at - index * MEGABYTE, end - index * MEGABYTE), at - from); at = end; }
      return { bytes: out, size };
    },
  };
}

const ROW = 64, TOWNS = ["Porto", "Osaka", "Lima", "Oslo", "Accra", "Quito", "Hobart"];
function readingRow(row: number) {
  const words = row === 0 ? "reading,town,degrees,note" : `${row},${TOWNS[row % 7]},${(12 + row % 170 / 10).toFixed(1)},${row === 1_900_000 ? "A heron at the door" : "Taken at the door"}`;
  return words.padEnd(ROW - 1, " ") + "\n";
}
/** A table of two million rows, made as it is read. Every row is as long as the next, so any part of it can be made alone. */
export function longTableSource(rows = 2_000_000): FileSource {
  const size = (rows + 1) * ROW;
  return {
    id: `long-table-${rows}`,
    list: async () => [{ path: "readings.csv", size }],
    async read(_path, { from, to }) {
      to = Math.min(to, size);
      const first = Math.floor(from / ROW);
      let text = "";
      for (let row = first; row * ROW < to; row++) text += readingRow(row);
      return { bytes: encoder.encode(text).slice(from - first * ROW, to - first * ROW), size };
    },
  };
}

/** A folder from the computer of whoever is looking. The files stay on it. */
export function folderSource(picked: readonly File[]): FileSource {
  const files = new Map(picked.map(file => [file.webkitRelativePath.split("/").slice(1).join("/") || file.name, file]));
  return {
    id: `folder:${picked[0]?.webkitRelativePath.split("/")[0] ?? ""}`,
    list: async () => [...files].map(([path, file]) => ({ path, size: file.size, version: `${file.lastModified}-${file.size}` })),
    async read(path, { from, to }) {
      const file = files.get(path);
      if (!file) throw new FileError("gone");
      return { bytes: new Uint8Array(await file.slice(from, to).arrayBuffer()), size: file.size };
    },
  };
}

const RECORD = 160;
/** Files whose text stands on a few very long lines, as a build or an export leaves them. */
export function longLinesSource(): FileSource {
  const code = (length: number) => { let text = "", at = 0; while (text.length < length) { text += `function t${at}(e,n){return e.map(r=>r.id===${at}?{...r,"label-${at}":n}:r)}`; at++; } return text; };
  const data = (length: number) => `[${Array.from({ length: Math.floor(length / RECORD) }, (_, at) => JSON.stringify({ id: at, town: TOWNS[at % TOWNS.length], note: `reading-${at}`.padEnd(RECORD - 60, ".") })).join(",")}]`;
  const files: Record<string, string> = {
    "app.min.js": `/* one long line */\n${code(900_000)}\n// the end\n`,
    "bundle.min.js": `/* one long line */\n${code(3 << 20)}\n// the end\n`,
    "events.json": data(3 << 20),
    "picture.ts": `${"const short = 1;\n".repeat(30)}const picture = "needle-first ${"iVBORw0KGgo".repeat(4000)} needle-middle ${"iVBORw0KGgo".repeat(4000)} needle-last";\n${"const shortAgain = 2;\n".repeat(200)}`,
    "wide.min.js": Array.from({ length: 60 }, () => code(15_000)).join("\n"),
  };
  const { "picture.ts": picture } = files as { "picture.ts": string };
  return memorySource("long-lines", files, {
    versions: [{ id: "before", label: "Since the last commit" }], recalls: false,
    changes: async () => [{ path: "picture.ts", kind: "modified" }],
    async read(path, { from, to, version }) {
      const words = path === "picture.ts" && version ? picture.replace("needle-last", "needle-before") : files[path];
      if (words === undefined) throw new FileError("gone");
      const bytes = encoder.encode(words);
      return { bytes: bytes.subarray(from, to), size: bytes.length };
    },
  });
}
