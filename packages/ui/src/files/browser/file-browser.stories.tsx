import type { Meta, StoryObj } from "@storybook/react";
import { Download, List } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "../../primitives/button";
import { Input } from "../../primitives/input";
import { FileBrowser } from "./file-browser";
import { FileBrowserTree } from "./file-browser-tree";
import { FileAction, FileBar } from "./file-controls";
import { FileView } from "./file-view";
import { gigabyteSource, linuxSource, documentsSource, longPaperSource, longLinesSource, longTableSource, packSource, playSource, repositorySource } from "./file-browser.fixtures";
import type { FileReader } from "./readers";
import { RowList, type RowListHandle } from "./row-list";
import { FileError, memorySource, readHttp, type FileEntry, type FileSource } from "./source";
import { Glance } from "./try-it.fixtures";
import { sealedPage } from "./sealed-page.fixtures";

const meta = { title: "Files/File browser", component: FileBrowser, parameters: { layout: "fullscreen" } } satisfies Meta<typeof FileBrowser>;
export default meta;
type Story = StoryObj;

const Page = ({ children }: { children: ReactNode }) => <div className="h-dvh">{children}</div>;
const readers = [sealedPage];

function Over({ make, ...props }: { make: () => FileSource } & Omit<Parameters<typeof FileBrowser>[0], "source">) {
  const source = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Page><FileBrowser source={source} readers={readers} page {...props} /></Page>;
}

/** A real repository with its releases to compare with. */
export const Repository: Story = { render: () => <Over make={repositorySource} title="@tangle-network/ui" /> };
/** The public files of a finished play, only to read. */
export const PublicPost: Story = { render: () => <Over make={playSource} title="The World, Warm" actions={<Button variant="ghost" size="icon-sm" aria-label="Download every file"><Download aria-hidden /></Button>} /> };
/** One JSON file that holds a whole play opens as a folder, beside records and plain JSON. */
export const Packs: Story = { render: () => <Over make={packSource} start="index.json" /> };
export const Documents: Story = { render: () => <Over make={documentsSource} path="interview-notes.pdf" /> };
/** 400 pages, read a part at a time. */
export const LongPaper: Story = { render: () => <Over remember={false} path="long-paper.pdf" make={() => {
  let all = 0;
  return longPaperSource(bytes => { all += bytes; document.documentElement.dataset.took = String(all); });
}} /> };
/** 86,680 files. Opening one needs a connection. */
export const HugeTree: Story = { render: () => <Over make={linuxSource} title="linux 6.12" start="Makefile" /> };
/** One text file of a gigabyte, read in ranges. */
export const HugeFile: Story = { render: () => <Over make={gigabyteSource} remember={false} /> };
/** Two million rows, read a screenful at a time. */
export const LongTable: Story = { render: () => <Over make={longTableSource} remember={false} path="readings.csv" /> };
/** Text on a few lines of up to three million characters, as a build or an export leaves it. */
export const LongLines: Story = { render: () => <Over make={longLinesSource} remember={false} path="picture.ts" /> };
/** A file served over HTTP from `?file=`, for measuring. */
export const Served: Story = { render: () => <Over remember={false} make={() => {
  const url = new URLSearchParams(location.search).get("file") ?? "/served.log";
  return { id: "served", list: async () => [{ path: "served.log" }], read: (_path, options) => readHttp(url, options) };
}} /> };

/** The ways an app holds it: in a block, a row, a column and a grid that would each let it be smaller. */
export const Places: Story = { render: () => {
  const how = new URLSearchParams(location.search).get("place") ?? "block";
  const source = useMemo(() => memorySource("places", { "a.md": "One short line.\n" }), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div data-place className="h-dvh" style={{ block: {}, row: { display: "flex" }, column: { display: "flex", flexDirection: "column", alignItems: "flex-start" }, grid: { display: "grid", justifyItems: "start" } }[how]}><FileBrowser source={source} remember={false} /></div>;
} };

/** What a post may carry: a short table, code, a film, a sound and a picture. */
export const SmallWork: Story = { render: () => <Over remember={false} make={() => memorySource("small-work", {
  "routes.csv": "route,before km,after km\n1,412.6,121.9\n2,388.1,118.4\n3,401.7,127.3\n4,395.0,116.2\n5,420.8,124.7\n6,379.5,119.8\n",
  "route.py": "def length(stops):\n    return sum(stops)\n", "uncrossing.webm": new Uint8Array(4), "street.mp3": new Uint8Array(4), "map.png": new Uint8Array(4),
})} /> };

/** Tables whose columns need different widths: dates and amounts, long numbers under long names, one long column among short ones. */
export const Tables: Story = { render: () => <Over remember={false} make={() => {
  const day = (at: number) => new Date(Date.UTC(2023, 2, 1 + at % 300)).toISOString().slice(0, 10);
  const orders = (count: number) => `day,order,currency,amount\n${Array.from({ length: count }, (_, at) => `${day(at)},order-${1000 + at},EUR,${(1000 + at % 5000 * 1.3).toFixed(2)}`).join("\n")}\n`;
  return memorySource("tables", {
    "towns.csv": "town,population\nPorto,231962\nLeuven,102851\nOsaka,2753862\nPrague,1357326\n",
    "orders.csv": orders(400), "long-orders.csv": orders(560_000),
    "readings.csv": `measured at,Settlement reference number,meter\n${Array.from({ length: 80 }, (_, at) => `${day(at)} 14:05:${10 + at % 50},${90071992547409 + at * 1111},M-${at}`).join("\n")}\n`,
    "notes.csv": `id,who,note,done\n${Array.from({ length: 80 }, (_, at) => `${at},WWW-${at},${"The meter by the river was read twice. ".repeat(1 + at % 7).trim()},yes`).join("\n")}\n`,
  });
}} /> };

/** A column beside something else: the list stands above the file it opened on. */
export const ListAbove: Story = { render: () => <div className="h-dvh w-full max-w-[26rem] bg-card"><FileBrowser listAbove remember={false} start="notes/crossings.md" source={above} /></div> };
const above = memorySource("above", {
  "README.md": "# Routes\n\nEvery stop once, then back.\n", "notes/crossings.md": "# Crossings\n\nA route that crosses itself can always be made shorter.\n",
  "src/route.py": "def length(stops):\n    return sum(stops)\n", "data/routes.csv": "route,km\n1,121.9\n2,118.4\n",
});

/** The same column, with changes to go through. */
export const ListAboveWithChanges: Story = { render: () => <div className="h-dvh w-full max-w-[26rem] bg-card"><FileBrowser listAbove remember={false} readers={readers} source={changing} /></div> };
const changing = repositorySource("above-changes");
/** The same column, with something to see before a file is open. */
export const ListAboveWithOverview: Story = { render: () => <div className="h-dvh w-full max-w-[26rem] bg-card"><FileBrowser listAbove remember={false} title="Routes" overview={<p className="p-6">Four files about one route.</p>} source={{ ...above, id: "above-overview" }} /></div> };
/** A reader with an action of its own. Where the name needs the room it stands in the menu with the views. */
export const ReaderAction: Story = { render: () => <Over remember={false} start="README.md" readers={[chapters]} make={() => memorySource("reader-action", {
  "README.md": "# Practices\n\nThree of them.\n", "notes/first.md": "# First\n", "notes/what-people-practise-most-slowly.md": "# Slowly\n",
})} /> };
const chapters: FileReader = { id: "chapters", label: "Read", reads: ({ path }) => path.endsWith(".md"), Reader: ({ path }) => {
  const [open, setOpen] = useState(false);
  return <><FileAction label="Contents" icon={<List aria-hidden />} onSelect={() => setOpen(true)} /><p className="p-6">{open ? "The chapters of " : "The words of "}{path}</p></>;
} };
/** An app with a place of its own around the files: whose they are, a wall of them, folders read when they are opened, and a reader that fetches for itself. */
export const Hosted: Story = { render: () => <Hosting /> };
const own: FileReader[] = [{ id: "own", label: "Read", alone: true, reads: ({ path }) => path.endsWith(".md"), Reader: ({ path }) => <p className="p-6">Read by the app: {path}</p> },
  { id: "own-source", label: "Source", alone: true, reads: ({ path }) => path.endsWith(".md"), Reader: ({ path }) => <p className="p-6">As it is written: {path}</p> }];
function Hosting() {
  const [path, setPath] = useState<string | null>(null), [read, setRead] = useState<ReadonlySet<string>>(new Set()), reads = useRef(0), tell = useRef<(entries: FileEntry[]) => void>(undefined);
  const source = useMemo<FileSource>(() => ({
    id: "hosted", search: async (words, { tell }) => { tell([{ path: "report.md", line: words === "bridge" ? undefined : 3, text: `One line about ${words}.` }]); return "2 files could not be read."; }, list: async () => [{ path: "report.md" }, { path: "routes.csv", by: "Ada" }, { path: "notes/" }],
    read: async () => { reads.current++; document.documentElement.dataset.reads = String(reads.current); const bytes = new TextEncoder().encode("route,km\n1,121\n"); return { bytes, size: bytes.length }; },
    watch: hear => { tell.current = entries => hear({ type: "changed", entries }); return () => { tell.current = undefined; }; },
  }), []);
  return <Page><FileBrowser source={source} readers={own} folders={[]} remember={false} path={path} onOpen={next => setPath(next ?? null)} notes={new Map(read.has("notes") ? [] : [["notes", "Not read"]])}
    onFolder={(folder, open) => { if (!open || read.has(folder)) return; setRead(new Set([...read, folder])); tell.current?.([{ path: "notes/first.md" }]); }}
    picker={<Button variant="ghost" size="sm">Ada’s files</Button>} foot={<p className="shrink-0 px-4 py-2 text-muted-foreground">Her computer is gone.</p>} actions={<Button variant="ghost" size="icon-sm" aria-label="Full screen"><List aria-hidden /></Button>}
    overview={<p className="p-6">A wall of three files.</p>} /><button type="button" className="sr-only" onClick={() => setPath(null)}>Back</button></Page>;
}
/** Every button at once over one short name: two ways to see the file, finding, taking it, and one of the app's own. */
export const EveryButton: Story = { render: () => <Over remember={false} start="index.html" actions={<Button variant="ghost" size="icon-sm" data-yields aria-label="Download all"><Download aria-hidden /></Button>}
  make={() => memorySource("every-button", { "index.html": "<!doctype html>\n<title>Hello</title>\n", "README.md": "# Hello\n" })} /> };
/** Names too long for the bar over a file. */
export const LongNames: Story = { render: () => <Over remember={false} start="conversations/slow-practices-today.json" make={() => memorySource("long-names", {
  "conversations/slow-practices-today.json": "{\n  \"asked\": \"Which of them helps?\"\n}\n", "README.md": "# Practices\n",
  "readings-from-the-northern-station-2023-03.csv": "day,mm\n1,4\n", "readings-from-the-northern-station-2023-06.csv": "day,mm\n1,2\n",
})} /> };

/** The first part of a file comes at once and the rest a second later, as over a slow line. */
export const SlowRest: Story = { render: () => <Over remember={false} make={() => {
  const lines = (line: (at: number) => string) => Array.from({ length: 9000 }, (_, at) => line(at)).join("\n");
  const source = memorySource("slow", {
    "start.txt": "Choose a file.", "notes.md": `# Notes\n\n${lines(at => `Reading ${at} was taken at the river.\n`)}`,
    "readings.csv": `day,place,degrees\n${lines(at => `${at},river east,${at % 40},${"dry ".repeat(40)}`)}`,
    "readings.json": JSON.stringify(Array.from({ length: 9000 }, (_, at) => ({ day: at, place: "river east", degrees: at % 40 }))),
    "readings.ts": lines(at => `export const reading${at} = ${at % 40};`),
  });
  const known = new Set<string>();
  return { ...source, read: async (path, options) => { if (known.has(path)) await new Promise(done => setTimeout(done, 1200)); known.add(path); return source.read(path, options); } };
}} path="start.txt" /> };

function Working({ online = true }: { online?: boolean }) {
  const source = useMemo(() => repositorySource("working"), []);
  useEffect(() => { const start = setTimeout(() => source.replay(), 1200); return () => clearTimeout(start); }, [source]);
  useEffect(() => { if (!online) { const drop = setTimeout(() => source.setOnline(false), 2500); return () => clearTimeout(drop); } }, [source, online]);
  return <Page><FileBrowser source={source} readers={readers} page remember={false} title="@tangle-network/ui" /></Page>;
}
/** An agent writes while someone reads. */
export const AgentWriting: Story = { render: () => <Working /> };
/** The connection drops. What is open stays. */
export const Offline: Story = { render: () => <Working online={false} /> };
const failing = (trouble: "denied" | "busy" | "offline"): (() => FileSource) => () => ({ id: trouble, list: async () => { throw new FileError(trouble); }, read: async () => { throw new FileError(trouble); } });
export const Failed: Story = { render: () => <Over make={failing("busy")} remember={false} /> };
export const Empty: Story = { render: () => <Over make={() => ({ id: "empty", list: async () => [], read: async () => { throw new FileError("gone"); } })} remember={false} /> };

/** One file in a chat: its name, its controls and nothing else. */
export const OneFileInAChat: Story = { render: () => <Glance /> };

function Alone() {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [words, setWords] = useState(""), [active, setActive] = useState<string>(), [folder, setFolder] = useState("");
  useEffect(() => { void repositorySource().list({}).then(setEntries); }, []);
  const found = useMemo(() => entries.filter(({ path }) => path.toLowerCase().includes(words.toLowerCase())), [entries, words]);
  return <div className="flex h-dvh max-w-sm flex-col">
    <div className="p-3"><Input aria-label="Filter files" placeholder="Filter files" value={words} onChange={event => setWords(event.target.value)} /></div>
    <p className="px-3 text-muted-foreground" role="status">{folder}</p>
    <div className="min-h-0 flex-1">{entries.length > 0 && <FileBrowserTree entries={found} active={active} onOpen={setActive} unfolded={words !== ""} onFolder={(path, open) => setFolder(`${path} ${open ? "opened" : "closed"}`)} label="Vault" />}</div>
  </div>;
}
/** The tree by itself, for an app that reads files its own way. */
function InItsOwnBar() {
  const [source] = useState(repositorySource), [bar, setBar] = useState<HTMLElement | null>(null);
  return <div className="flex h-dvh flex-col bg-card text-[length:var(--type-secondary,15px)] @container/files">
    <div className="flex h-11 shrink-0 items-center gap-1 border-b border-border px-3"><strong className="flex-1 font-medium">package.json</strong><div ref={setBar} className="flex items-center gap-0.5" /></div>
    <div className="min-h-0 flex-1"><FileBar host={bar}><FileView source={source} path="package.json" only="Source" /></FileBar></div>
  </div>;
}
/** A page with a bar of its own, and one way to read the file. */
export const OneFileInItsOwnBar: Story = { render: () => <InItsOwnBar /> };

/** Folders that are read when they are opened. `late` never answers the first time. */
export const FoldersReadLater: Story = { render: () => <Later /> };
function Later() {
  const inside: Record<string, string[]> = { data: ["data/readings.csv", "data/raw/"], "data/raw": ["data/raw/july.csv"], late: ["late/found.md"] };
  const [read, setRead] = useState<Record<string, string[]>>({}), [notes, setNotes] = useState<ReadonlyMap<string, string>>(new Map([["brief.md", "In part"]])), tried = useRef(new Set<string>());
  const entries = useMemo(() => {
    const list = (paths: string[]): string[] => paths.flatMap(path => path.endsWith("/") && read[path.slice(0, -1)] ? list(read[path.slice(0, -1)]!) : [path]);
    return list(["brief.md", "data/", "late/"]).map(path => ({ path }));
  }, [read]);
  const note = (path: string, word?: string) => setNotes(notes => { const next = new Map(notes); if (word) next.set(path, word); else next.delete(path); return next; });
  const [open, setOpen] = useState<string>();
  return <div className="h-dvh w-72 bg-card"><FileBrowserTree label="Folders" entries={entries} notes={notes} active={open} onOpen={setOpen} expanded={[]} onFolder={(path, opened) => {
    if (!opened || read[path]) return;
    note(path, "Reading");
    setTimeout(() => { if (path === "late" && !tried.current.has(path)) { tried.current.add(path); note(path, "Open again"); } else { note(path); setRead(read => ({ ...read, [path]: inside[path]! })); } }, 300);
  }} /></div>;
}
export const TreeAlone: Story = { render: () => <Alone /> };

const crew = ["agents/7f3a91c2/src/parse.ts", "agents/7f3a91c2/src/parse.test.ts", "agents/7f3a91c2/notes.md", "agents/b04e6d18/web/table.tsx", "agents/b04e6d18/web/old-table.tsx", "agents/c9921f05/plan/", "agents/c9921f05/plan/outline.md", "pages/Findings.md", "pages/2026-05-03-how-readers-move-between-tables-and-notes.md", "pages/Sources.md"];
const crewNames = new Map([["agents/7f3a91c2", "Parser"], ["agents/b04e6d18", "Table maker"], ["agents/c9921f05", "Planner"]]);
const crewMarks = new Map([["agents/7f3a91c2/src/parse.ts", "modified"], ["agents/7f3a91c2/src/parse.test.ts", "added"], ["agents/b04e6d18/web/old-table.tsx", "deleted"], ["pages/Findings.md", "added"], ["pages/2026-05-03-how-readers-move-between-tables-and-notes.md", "modified"]] as const);
function Crew() {
  const [active, setActive] = useState<string>(), [folder, setFolder] = useState("");
  return <div className="flex h-dvh max-w-xs flex-col">
    <p className="px-3 text-muted-foreground" role="status">{active ?? folder}</p>
    <div className="min-h-0 flex-1"><FileBrowserTree entries={crew.map(path => ({ path }))} marks={crewMarks} names={crewNames} active={active} onOpen={setActive} onFolder={(path, open) => setFolder(`${path} ${open ? "opened" : "closed"}`)} /></div>
  </div>;
}
/** What happened to each file, and folders that go by a name instead of an id. */
export const MarksAndNames: Story = { render: () => <Crew /> };

const alike = ["orders-2023-03.csv", "orders-2023-04.csv", "readings-from-the-northern-station-2023-03.csv", "readings-from-the-northern-station-2023-04.csv", "README.md"];
/** Names that begin alike, in a narrow list and a wider one. */
export const NamesAlike: Story = { render: () => <div className="flex h-dvh gap-3 p-2">{["w-40", "w-48"].map(wide => <div key={wide} data-list className={`${wide} shrink-0`}><FileBrowserTree label={wide} entries={alike.map(name => ({ path: `data/${name}` }))} onOpen={() => undefined} /></div>)}</div> };

/** The tree in boxes that have no height of their own: a few files, and many. */
export const TreesWithoutAHeight: Story = { render: () => <div className="space-y-6 p-4">
  <section aria-label="A few" className="max-w-xs rounded-lg border border-border"><FileBrowserTree entries={crew.map(path => ({ path }))} expanded={["pages/"]} onOpen={() => undefined} label="A few files" /></section>
  <section aria-label="Many" className="max-w-xs rounded-lg border border-border"><FileBrowserTree entries={Array.from({ length: 5000 }, (_, i) => ({ path: `note-${String(i).padStart(4, "0")}.md` }))} onOpen={() => undefined} label="Many files" /></section>
  <p>What comes after the trees.</p>
</div> };

/** Every jump comes with a new count, as it can while a file is still being counted. */
function Jumps() {
  const [count, setCount] = useState(2_000_000), list = useRef<RowListHandle>(null);
  const jump = (name: string, row: number, where?: "top" | "end") => <Button size="sm" variant="outline" onClick={() => { list.current?.show(row, where); setCount(count + 337); }}>{name}</Button>;
  return <div className="flex h-dvh flex-col">
    <div className="flex gap-2 p-3">{jump("End", count - 1, "end")}{jump("Home", 0, "top")}{jump("Row 1,000,000", 999_999)}{jump("Row 1,999,900", 1_999_899)}
      <Button size="sm" variant="outline" onClick={() => setCount(count + 5_000)}>Longer</Button><Button size="sm" variant="outline" onClick={() => setCount(count - 4_000)}>Shorter</Button><p role="status">{count.toLocaleString("en-US")}</p></div>
    <div className="min-h-0 flex-1"><RowList handle={list} label="Rows" count={count} estimate={36} row={index => <div key={index} data-row={index + 1} style={{ height: 36 + index % 3 * 9 }}>{(index + 1).toLocaleString("en-US")}</div>} /></div>
  </div>;
}
export const JumpsWhileCounting: Story = { render: () => <Jumps /> };
