import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it, vi } from "vitest";
import { matchPath } from "./finder";
import { Shelf, filesInside, withFolders } from "./folders";
import { jsonRows, parseJson } from "./json-reader";
import { LINE_PART, LineIndex, longLineLanguage, type TextHit } from "./lines";
import { pathFrom } from "./markdown-reader";
import { shownPaths } from "./shown-paths";
import { FileError, OpenBytes, memorySource, readHttp, type FileEntry, type FileEvent, type FileSource } from "./source";
import { FilesStore, SINCE_SEEN, likeliest } from "./store";
import { LongTable } from "./long-rows";
import { recordRows } from "./table-reader";

const entries = (...paths: string[]) => paths.map(path => ({ path, version: "1" }));
const text = (lines: number) => Array.from({ length: lines }, (_, i) => `line ${i + 1}${i % 7 ? "" : " ünusual".repeat(3)}`).join("\n");

describe("a file read in ranges", () => {
  const long = text(400_000);
  const source = memorySource("long", { "a.log": long });
  const read = vi.fn(source.read);
  const ranged: FileSource = { ...source, read };

  it("opens with one short read", async () => {
    const file = await OpenBytes.open(ranged, "a.log");
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.mock.calls[0]![1].to).toBeLessThan(file.size);
    expect(file.size).toBe(new TextEncoder().encode(long).length);
  });
  it("numbers every line and lands on any of them", async () => {
    const index = new LineIndex(await OpenBytes.open(ranged, "a.log"));
    expect((await index.lines(0, 2)).rows.map(row => row.text)).toEqual(long.split("\n").slice(0, 2));
    await index.build(new AbortController().signal, () => undefined);
    expect(index.count).toBe(400_000);
    for (const line of [0, 1, 199_999, 399_998]) expect((await index.lines(line, 2)).rows.map(row => row.text)).toEqual(long.split("\n").slice(line, line + 2));
  });
  it("finds words across the edges of its blocks", async () => {
    const index = new LineIndex(await OpenBytes.open(ranged, "a.log")), hits: TextHit[] = [];
    await index.search("LINE 3999", new AbortController().signal, found => hits.push(...found));
    const want = long.split("\n").flatMap((line, i) => line.includes("line 3999") ? [i] : []);
    expect(hits.map(hit => hit.line)).toEqual(want);
    const other: TextHit[] = [];
    await index.search("ünusual", new AbortController().signal, found => other.push(...found));
    expect(other).toHaveLength(Math.ceil(400_000 / 7) * 3);
  });
  it("ends a file with a last empty line as an editor does", async () => {
    const index = new LineIndex(await OpenBytes.open(memorySource("x", { a: "one\r\ntwo\n" }), "a"));
    expect((await index.lines(0, 5)).rows.map(row => row.text)).toEqual(["one", "two", ""]);
  });
});

describe("a very long line", () => {
  // Three bytes a letter, so a part can end inside one.
  const long = "日本語".repeat(500_000) + "needle" + "x".repeat(5000), text = `first\n${long}\r\nlast`;
  const read = async (counted: boolean) => {
    const file = await OpenBytes.open(memorySource("x", { a: text }), "a"), index = new LineIndex(file);
    if (counted) await index.build(new AbortController().signal, () => undefined);
    return index;
  };
  it("is shown a part at a time, with every letter whole", async () => {
    for (const counted of [true, false]) {
      const index = await read(counted), { rows } = await index.lines(0, 5);
      expect(rows.map(row => [row.text.length, row.more])).toEqual([[5, false], [Math.floor(LINE_PART / 3), true], [4, false]]);
      let row = rows[1]!, all = row.text, parts = 1;
      while (row.more) { row = await index.part(row, row.to); all += row.text; parts++; }
      expect(all === long).toBe(true);
      expect(parts).toBeGreaterThan(250);
      expect(await index.whole(row) === long).toBe(true);
    }
  });
  it("leaves the colours off when many lines are long, and on otherwise", () => {
    expect(longLineLanguage(Array(60).fill("x".repeat(15_000)).join("\n"))).toBe("text");
    expect(longLineLanguage(`${"const a = 1;\n".repeat(50_000)}${"x".repeat(80_000)}`)).toBeUndefined();
    expect(longLineLanguage("", "x".repeat(200_000))).toBe("text");
  });
  it("gives a match its place in the line, also past the first megabyte", async () => {
    const index = await read(true), hits: TextHit[] = [];
    await index.search("needle", new AbortController().signal, found => hits.push(...found));
    expect(hits).toEqual([{ line: 1, at: 6 + 4_500_000, column: 4_500_000 }]);
    const row = (await index.lines(1, 1)).rows[0]!, part = await index.part(row, hits[0]!.column - 100);
    expect(part.text).toContain("needle");
    expect(part.text).not.toContain("\uFFFD");
    expect(part.more).toBe(false);
  });
});

describe("the file that opens first", () => {
  it("is what a person would look at", () => {
    expect(likeliest(entries("src/index.html", "README.md", "zz.ts"))).toBe("README.md");
    expect(likeliest(entries("node_modules/a/README.md", "src/a.ts", "docs/deep/guide.md"))).toBe("src/a.ts");
    expect(likeliest(entries("index.html", "README.md"))).toBe("index.html");
    expect(likeliest(entries("page/index.html", "README.md", ".gitignore"))).toBe("page/index.html");
    expect(likeliest(entries("a.ts", "b.ts"), { start: "b.ts" })).toBe("b.ts");
    expect(likeliest(entries("a.ts", "README.md"), { writing: "a.ts" })).toBe("a.ts");
    expect(likeliest([])).toBeUndefined();
  });
});

describe("the finder", () => {
  it("puts the file's own name before its folders", () => {
    const paths = ["store/readme.md", "src/files/store.ts", "src/story.ts", "lib/other.ts"];
    const order = paths.flatMap(path => { const score = matchPath(path, "store"); return score === undefined ? [] : [{ path, score }]; }).sort((a, b) => a.score - b.score);
    expect(order[0]!.path).toBe("src/files/store.ts");
    expect(matchPath("src/files/store.ts", "sfst")).toBeDefined();
    expect(matchPath("src/files/store.ts", "xyz")).toBeUndefined();
  });
});

it("follows links between documents", () => {
  expect(pathFrom("docs/a/b.md", "../c.png?raw=1#x")).toBe("docs/c.png");
  expect(pathFrom("docs/a.md", "/README.md")).toBe("README.md");
  expect(pathFrom("a.md", "https://example.com")).toBeUndefined();
  expect(pathFrom("a.md", "#part")).toBeUndefined();
});

it("reads the start and any part of a gigabyte over HTTP without fetching the rest", async () => {
  const ROW = 64, size = 1 << 30, row = (line: number) => `row ${line}`.padEnd(ROW - 1) + "\n";
  let sent = 0, hides = false;
  const server = createServer((request, response) => {
    const [, from = "0", to = ""] = /bytes=(\d+)-(\d+)/.exec(request.headers.range ?? "") ?? [];
    const start = Number(from), end = Math.min(size, Number(to || size - 1) + 1), first = Math.floor(start / ROW);
    const body = Buffer.from(Array.from({ length: Math.ceil(end / ROW) - first }, (_, i) => row(first + i)).join("")).subarray(start - first * ROW, end - first * ROW);
    sent += body.length;
    response.writeHead(206, { ...(!hides && { "content-range": `bytes ${start}-${end - 1}/${size}` }), "access-control-allow-origin": "*" }).end(body);
  });
  await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
  try {
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/server.log`;
    const file = await OpenBytes.open({ id: "http", list: async () => [], read: (_, options) => readHttp(url, options) }, "server.log"), index = new LineIndex(file);
    expect(file.size).toBe(size);
    expect((await index.lines(0, 40)).rows[39]!.text.trim()).toBe("row 39");
    expect(sent).toBeLessThan(2 << 20);
    const last = new TextDecoder().decode(await file.read(size - ROW, size));
    expect(last.trim()).toBe(`row ${size / ROW - 1}`);
    expect(sent).toBeLessThan(4 << 20);
    hides = true;
    expect(await readHttp(url, { from: 0, to: 64, size })).toMatchObject({ size });
    expect(sent).toBeLessThan(4 << 20);
  } finally { server.close(); }
});

describe("what a browser remembers", () => {
  function working() {
    const files: Record<string, string> = { "README.md": "1", "a.ts": "1", "b.ts": "1" };
    let tell: (event: FileEvent) => void = () => undefined;
    const source: FileSource = {
      ...memorySource("work", files), id: `work-${Math.random()}`,
      list: async () => Object.entries(files).map(([path, version]) => ({ path, version })),
      watch: listen => { tell = listen; return () => undefined; },
    };
    return { files, source, change: (path: string, version: string) => { files[path] = version; tell({ type: "changed", entries: [{ path, version }] }); }, tell: (event: FileEvent) => tell(event) };
  }
  const settled = () => new Promise(done => setTimeout(done, 5));

  it("marks nothing on a first visit, and later only what is newer than the last look", async () => {
    const { source, change } = working(), store = new FilesStore(source);
    const stop = store.start();
    await settled();
    expect(store.snapshot.active).toBe("README.md");
    expect(store.snapshot.fresh.size).toBe(0);
    change("a.ts", "2");
    expect(store.snapshot.fresh.get("a.ts")).toBe("changed");
    change("README.md", "2");
    expect(store.snapshot.fresh.has("README.md")).toBe(false);
    await store.compare(SINCE_SEEN);
    expect(store.snapshot.changes).toEqual([{ path: "README.md", kind: "modified" }, { path: "a.ts", kind: "modified" }]);
    store.open("a.ts");
    expect(store.snapshot.fresh.size).toBe(0);
    expect(store.seenVersion("a.ts")).toBe("1");
    stop();
    const again = new FilesStore(source);
    again.start();
    await settled();
    expect(again.snapshot.tabs).toEqual(["README.md", "a.ts"]);
    expect(again.snapshot.active).toBe("a.ts");
  });
  it("follows an agent until the person opens a file themselves", async () => {
    const { source, tell } = working(), store = new FilesStore(source, { remember: false });
    store.start();
    await settled();
    tell({ type: "writing", path: "a.ts", line: 4 });
    expect(store.snapshot.active).toBe("README.md");
    store.follow(true);
    expect(store.snapshot).toMatchObject({ active: "a.ts", target: { line: 4 } });
    tell({ type: "writing", path: "b.ts", line: 1 });
    expect(store.snapshot.active).toBe("b.ts");
    store.open("README.md");
    tell({ type: "writing", path: "a.ts", line: 9 });
    expect(store.snapshot).toMatchObject({ active: "README.md", following: false });
  });
  it("keeps unsaved words past their tab, and never writes over newer work unasked", async () => {
    const { files, source, change } = working(), written: string[] = [];
    source.write = async (path, text, { version }) => { if (version !== files[path]) throw new FileError("conflict"); written.push(text); change(path, `${version}+`); };
    const store = new FilesStore(source, { remember: false });
    store.start();
    await settled();
    store.open("a.ts");
    store.draft("a.ts", "mine");
    store.close("a.ts");
    expect(store.snapshot.drafts.get("a.ts")).toBe("mine");
    change("a.ts", "2");
    expect(store.stale("a.ts")).toBe(true);
    await expect(store.save("a.ts")).rejects.toMatchObject({ trouble: "conflict" });
    expect(store.snapshot.drafts.get("a.ts")).toBe("mine");
    await store.save("a.ts", true);
    expect(written).toEqual(["mine"]);
    expect(store.snapshot.drafts.size).toBe(0);
    expect(store.stale("a.ts")).toBe(false);
  });
  it("keeps what changed while the list was being read", async () => {
    const { source, tell } = working(), answers: ((entries: FileEntry[]) => void)[] = [];
    const store = new FilesStore({ ...source, list: () => new Promise(done => answers.push(done)) }, { remember: false });
    const paths = () => store.snapshot.entries.map(entry => `${entry.path} ${entry.version}`).sort();
    store.start();
    tell({ type: "changed", entries: [{ path: "new.ts", version: "1" }, { path: "a.ts", version: "2" }], removed: ["b.ts"] });
    answers[0]!([{ path: "a.ts", version: "1" }, { path: "b.ts", version: "1" }]);
    await settled();
    expect(paths()).toEqual(["a.ts 2", "new.ts 1"]);
    expect(store.snapshot.state).toBe("ready");
    // Asked twice, and the first answer comes last.
    void store.load();
    void store.load();
    answers[2]!([{ path: "c.ts", version: "1" }]);
    answers[1]!([{ path: "old.ts", version: "1" }]);
    await settled();
    expect(paths()).toEqual(["c.ts 1"]);
  });
  it("says why a list could not be read and reads it again", async () => {
    let up = false;
    const store = new FilesStore({ ...memorySource("down", { a: "1" }), list: async () => { if (!up) throw new FileError("busy"); return [{ path: "a" }]; } }, { remember: false });
    store.start();
    await settled();
    expect(store.snapshot.state).toBe("busy");
    up = true;
    await store.load();
    expect(store.snapshot).toMatchObject({ state: "ready", active: "a" });
  });
});

describe("a source that is a live disk", () => {
  const live = (changes: FileSource["changes"]) => { let tell: (event: FileEvent) => void = () => undefined; return { tell: (event: FileEvent) => tell(event), source: { ...memorySource("live", { "a.ts": "1", "b.ts": "2" }), recalls: false as const, versions: [{ id: "HEAD", label: "Since the last commit" }], changes, watch: (hear: typeof tell) => { tell = hear; return () => undefined; } } }; };
  it("shows only the changes, and gives a chosen file to the page", async () => {
    const onOpen = vi.fn(), { source } = live(async () => [{ path: "a.ts", kind: "modified" }]);
    const store = new FilesStore(source, { remember: false, reviewing: true, onOpen });
    store.start();
    await vi.waitFor(() => expect(store.snapshot.compared).toBe("ready"));
    expect(store.snapshot).toMatchObject({ reviewing: true, since: "HEAD", tabs: [], changes: [{ path: "a.ts" }] });
    expect(onOpen).not.toHaveBeenCalled();
    store.open("a.ts");
    expect(onOpen).toHaveBeenCalledWith("a.ts");
    expect(store.snapshot.reviewing).toBe(true);
  });
  it("says a comparison failed, keeps the last one, and reads it again after a commit", async () => {
    const changes = vi.fn<NonNullable<FileSource["changes"]>>().mockRejectedValueOnce(new FileError("offline")).mockResolvedValueOnce([{ path: "a.ts", kind: "modified" }]).mockRejectedValueOnce(new FileError("busy")).mockResolvedValue([]);
    const { source, tell } = live(changes), store = new FilesStore(source, { remember: false, reviewing: true });
    store.start();
    await vi.waitFor(() => expect(store.snapshot.compared).toBe("offline"));
    const again = () => tell({ type: "changed", entries: [] });
    again();
    await vi.waitFor(() => expect(store.snapshot.changes).toHaveLength(1));
    again();
    await vi.waitFor(() => expect(store.snapshot.compared).toBe("busy"));
    expect(store.snapshot.changes).toHaveLength(1);
    again();
    await vi.waitFor(() => expect(store.snapshot).toMatchObject({ compared: "ready", changes: [] }));
  });
});

describe("a file nobody chose", () => {
  const source = memorySource("guess", { "README.md": "read", "a.ts": "code" });
  const opened = async (options = {}) => { const onOpen = vi.fn(), store = new FilesStore(source, { remember: false, onOpen, ...options }); store.start(); await vi.waitFor(() => expect(store.snapshot.state).toBe("ready")); return { store, onOpen }; };
  it("opens as a guess, and is not told as a choice until someone reads it", async () => {
    const { store, onOpen } = await opened();
    expect([store.snapshot.active, store.snapshot.guessed]).toEqual(["README.md", true]);
    await store.load();
    expect(store.snapshot.guessed).toBe(true);
    expect(onOpen).not.toHaveBeenCalled();
    store.settle();
    expect(store.snapshot.guessed).toBe(false);
    expect(onOpen).toHaveBeenCalledWith("README.md");
  });
  it("is no guess when the host or the person named it", async () => {
    for (const options of [{ path: "a.ts" }, { start: "a.ts" }]) expect((await opened(options)).store.snapshot).toMatchObject({ active: "a.ts", guessed: false });
    const { store } = await opened();
    store.open("a.ts");
    expect(store.snapshot.guessed).toBe(false);
  });
});

describe("a file that holds files", () => {
  const signal = new AbortController().signal, read = async (source: FileSource, path: string) => new TextDecoder().decode((await source.read(path, { from: 0, to: 1 << 20 })).bytes);
  const pack = (files: Record<string, string>, more: object = {}) => JSON.stringify({ what: "A small play.", how_to_unpack: "Write them out.", files, ...more });
  const paths = async (source: FileSource) => (await source.list({ signal })).map(entry => entry.path);
  const store = (source: FileSource, options = {}) => new FilesStore(withFolders(source), { remember: false, ...options });
  const opened = async (files: FilesStore, path: string) => { files.open(path); return files.enter(path, await OpenBytes.open(files.source, path)); };

  it("stands in the tree as a folder, and opens on the file that says most", async () => {
    const picture = btoa("\x89PNG and the rest of it"), files = store(memorySource("post", { "notes.md": "n", "play.json": pack({ "src/a.ts": "a", "docs/guide.md": "g" }, { pictures: { "one.png": picture }, score: { best: 3 }, sessions: [{ agent: "Maker", steps: [{ said: "Done." }] }] }) }));
    files.start();
    await vi.waitFor(() => expect(files.snapshot.active).toBe("notes.md"));
    expect(await opened(files, "play.json")).toBe(true);
    expect(files.snapshot.entries.map(entry => entry.path).sort()).toEqual(["notes.md", "play.json/README.md", "play.json/about/how_to_unpack.txt", "play.json/about/score.json", "play.json/conversations/Maker.json", "play.json/docs/guide.md", "play.json/one.png", "play.json/src/a.ts"]);
    expect(files.snapshot).toMatchObject({ active: "play.json/README.md", tabs: ["notes.md", "play.json/README.md"] });
    expect(files.snapshot.fresh.size).toBe(0);
    expect(await read(files.source, "play.json/src/a.ts")).toBe("a");
    expect((await files.source.read("play.json/one.png", { from: 0, to: 9 })).bytes[0]).toBe(0x89);
    expect(files.byPath.get("play.json/src/a.ts")?.fixed).toBe(true);
  });
  it("leaves ordinary JSON a file, and one that only looks like a pack", async () => {
    const source = withFolders(memorySource("plain", { "package.json": '{"files":["dist"]}', "broken.json": '{"files": {', "list.json": '{"files":{"a":1}}' }));
    for (const path of ["package.json", "broken.json", "list.json"]) expect(await source.enter!(path)).toBe(false);
    expect(await paths(source)).toEqual(["package.json", "broken.json", "list.json"]);
  });
  it("keeps a stranger's paths inside the folder", async () => {
    const source = withFolders(memorySource("odd", { "p.json": pack(JSON.parse('{"../../up.md":"u","/root.txt":"r","__proto__":"p"}')) }));
    expect(await source.enter!("p.json")).toBe(true);
    expect((await paths(source)).sort()).toEqual(["p.json/README.md", "p.json/__proto__", "p.json/about/how_to_unpack.txt", "p.json/root.txt", "p.json/up.md"]);
  });
  it("shows sealed files of any kind, and keeps two that come to one path", async () => {
    const bytes = Uint8Array.from({ length: 5000 }, (_, i) => i * 7 & 255), base64 = Buffer.from(bytes).toString("base64");
    const source = filesInside(memorySource("post", { "p.json": pack({ "../common/a.js": "one", "common/a.js": "two" }, { fonts: { "common/raw.bin": base64, "data.json.gz": base64, "common/a.js": base64 }, notes_by_name: { "a.txt": "short" } }) }), "p.json");
    expect((await paths(source)).sort()).toEqual(["README.md", "about/how_to_unpack.txt", "about/notes_by_name.json", "common/a (2).js", "common/a (3).js", "common/a.js", "common/raw.bin", "data.json.gz"]);
    for (const [from, to] of [[0, 5000], [1, 2], [2, 4999], [4998, 9000]]) expect((await source.read("common/raw.bin", { from: from!, to: to! })).bytes).toEqual(bytes.slice(from, to));
    expect((await source.list({ signal })).find(entry => entry.path === "common/raw.bin")?.size).toBe(5000);
  });
  it("never lets a file and a folder share a name", () => {
    const shelf = new Shelf<number>();
    expect([shelf.add("a", 1), shelf.add("a/b", 2), shelf.add("a/b/c", 3), shelf.add("x/y", 4), shelf.add("x", 5), shelf.add("..", 6)]).toEqual(["a", "a (2)/b", "a (2)/b (2)/c", "x/y", "x (2)", "file"]);
    const names = [...shelf.files.keys()];
    expect(names).toHaveLength(6);
    for (const name of names) expect(names.some(other => other.startsWith(`${name}/`))).toBe(false);
  });
  it("shows one pack's files on their own", async () => {
    const outer = memorySource("post", { "p.json": pack({ "a.md": "a" }), "x.json": "[]" });
    expect((await paths(filesInside(outer, "p.json"))).sort()).toEqual(["README.md", "a.md", "about/how_to_unpack.txt"]);
    await expect(filesInside(outer, "x.json").list({ signal })).rejects.toMatchObject({ trouble: "unreadable" });
  });
  it("is read again when it is written again", async () => {
    const files = { "p.json": pack({ "a.md": "a", "b.md": "b" }) };
    let tell: (event: FileEvent) => void = () => undefined;
    const source = withFolders({ ...memorySource("live", files), watch: hear => { tell = hear; return () => undefined; } }), heard = vi.fn();
    source.watch!(heard);
    await source.enter!("p.json");
    files["p.json"] = pack({ "a.md": "a", "c.md": "c" });
    heard.mockClear();
    tell({ type: "changed", entries: [{ path: "p.json", version: "2" }] });
    await vi.waitFor(() => expect(heard).toHaveBeenCalledWith(expect.objectContaining({ removed: ["p.json", "p.json/b.md"] })));
    expect((await paths(source)).sort()).toEqual(["p.json/README.md", "p.json/a.md", "p.json/about/how_to_unpack.txt", "p.json/c.md"]);
  });
  it("still saves and compares through a source that is a class", async () => {
    class Disk { id = "disk"; #written: string[] = []; async list() { return [{ path: "a.ts" }]; } async read() { return { bytes: new Uint8Array(), size: 0 }; } async write(_path: string, text: string) { this.#written.push(text); } get written() { return this.#written; } }
    const disk = new Disk();
    await withFolders(disk).write!("a.ts", "mine", {});
    expect(disk.written).toEqual(["mine"]);
  });
});

describe("JSON", () => {
  it("shows what is open and keeps every digit", () => {
    const root = parseJson('{"id":12345678901234567890,"a/b":[{"x":1},{}],"none":null}');
    expect(jsonRows(root, new Set()).map(row => [row.name, row.inside])).toEqual([["id", undefined], ["a/b", 2], ["none", undefined]]);
    expect(jsonRows(root, new Set(["/a~1b", "/a~1b/0"])).map(row => `${row.depth}${row.name}`)).toEqual(["0id", "0a/b", "10", "2x", "11", "0none"]);
  });
  it("puts lines of records in the columns they share", () => {
    expect(recordRows(['{"a":1,"b":{"c":2}}', "", '{"b":"x","d":null}', "torn {"])).toEqual([["a", "b", "d", ""], ["1", '{"c":2}'], [undefined, "x", ""], [undefined, undefined, undefined, "torn {"]].map(row => Object.assign([], row)));
  });
});

describe("a table of any length", () => {
  const open = async (text: string, mark?: string) => { const table = await LongTable.open(await OpenBytes.open(memorySource("t", { t: text }), "t"), mark); while (!table.done) await table.advance(); return table; };
  const find = async (table: LongTable, words: string) => { const rows: number[] = []; for await (const part of table.search(words)) rows.push(...part.rows); return rows; };

  it("keeps a quoted cell whole, with its commas, quotes and line breaks", async () => {
    const table = await open('\uFEFFa,b\r\n1,"x, ""y""\nz"\r\n2,\r\n', ",");
    expect(table.columns).toEqual(["a", "b"]);
    expect(await table.read(0, 9)).toEqual([["1", 'x, "y"\nz'], ["2", ""]]);
    expect(await find(table, '"y"')).toEqual([0]);
    expect(await find(table, "a")).toEqual([]);
  });

  it("reads and finds any row of a long one", async () => {
    const table = await open(`n,word\n${Array.from({ length: 60_000 }, (_, n) => `${n},${n % 20_000 === 7 ? "heron" : "a word that fills the row"}\n`).join("")}`, ",");
    expect(table.count).toBe(60_000);
    expect(await table.read(59_998, 60_010)).toEqual([["59998", "a word that fills the row"], ["59999", "a word that fills the row"]]);
    expect(await find(table, "heron")).toEqual([7, 20_007, 40_007]);
    const near = await table.near(1_000_000, 50);
    expect(near).toHaveLength(50);
    expect(await table.rowAt(near[20]!.at)).toBe(Number(near[20]!.cells[0]));
  });

  it("makes columns of the fields in JSON lines, keeps long numbers, and finds words as people read them", async () => {
    const table = await open('{"id":12345678901234567890,"said":"caf\\u00e9"}\n{"more":{"a":1}}\nloose\n');
    expect(table.columns).toEqual(["id", "said", "more", "value"]);
    const [first, second] = await table.read(0, 3);
    expect(first).toEqual(["12345678901234567890", "café", "", ""]);
    expect(second![2]).toContain('"a"');
    expect(await find(table, "café")).toEqual([0]);
    expect(await find(table, "said")).toEqual([]);
  });
});

describe("folders that go by another name", () => {
  const names = new Map([["code/a1", "Ada"], ["code/b2/", "Ada"], ["code/c3", "Lin / notes"], ["code/d4", "docs"], ["code/e5", " "], ["gone", "Nobody"]]);
  const paths = ["code/a1/x.ts", "code/b2/x.ts", "code/c3/deep/y.ts", "code/d4/z.ts", "code/docs/z.ts", "code/e5/", "readme.md"];

  it("shows the names, says which is which when two are alike, and finds the way back", () => {
    const drawn = shownPaths(paths, names);
    expect(drawn.paths).toEqual(["code/Ada · a1/x.ts", "code/Ada · b2/x.ts", "code/Lin \u2215 notes/deep/y.ts", "code/docs · d4/z.ts", "code/docs/z.ts", "code/e5/", "readme.md"]);
    expect(drawn.paths.map(drawn.real)).toEqual(paths);
    expect(drawn.real("code/Lin \u2215 notes/deep/")).toBe("code/c3/deep/");
    expect(["code/c3", "code/c3/", "code/c3/deep", "code/e5", "code"].map(drawn.named)).toEqual([true, true, false, false, false]);
  });

  it("leaves paths alone without names", () => {
    expect(shownPaths(paths).paths).toBe(paths);
  });
});
