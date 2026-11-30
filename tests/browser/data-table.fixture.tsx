import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  DataTable,
  DataTableBar,
  DataTableFrame,
  DataTableLoading,
  DataTableMoney,
  DataTableNote,
  DataTableStatus,
  type DataTableColumn,
} from "../../packages/ui/src/primitives/data-table";
// Brand's tokens and UI's presentation contract only, no Tailwind: the table must hold up in a consumer that compiles none.
import "../../packages/brand/src/styles/tokens.css";
import "../../packages/brand/src/styles/named-themes.css";
import "../../packages/ui/src/styles/presentation.css";

const theme = new URL(location.href).searchParams.get("theme") ?? "dark";
document.documentElement.setAttribute("data-theme", theme);
document.documentElement.style.colorScheme = theme;
document.body.style.cssText = "margin:0;padding:16px;background:hsl(var(--hsl-background));color:hsl(var(--foreground));font-family:system-ui,sans-serif;";

interface Run { id: string; state: string; word: string; wall: number | null; tries: number | null; best: string; usd: number | null; qualifier?: "at-least" | "estimated" }

// Worst-case rows: a long unbreakable name, every state, an unpriced and an unmeasured run, and more than twenty rows.
const STATES: [string, string][] = [["live", "live"], ["passed", "Passed"], ["failed", "Failed"], ["cancelled", "Cancelled"], ["queued", "Queued"]];
const RUNS: Run[] = Array.from({ length: 24 }, (_, i) => {
  const [state, word] = STATES[i % STATES.length]!;
  return {
    id: i === 0 ? "procedure-census-matrix-m54-team-web-20261127b-a-very-long-run-name-with-no-breaks" : `run-${String(27 - i).padStart(2, "0")}${"ab"[i % 2]}`,
    state, word,
    wall: i === 3 ? null : Number(((i * 7.3) % 9.7 + 0.1).toFixed(1)),
    tries: i % 4 === 0 ? null : (i % 9) + 1,
    best: i % 3 === 0 ? "no pass yet · reached evidence v1 rc2" : i % 3 === 1 ? "1 check, no release" : "passed contract v2 rc1 with a long qualifying note that has to wrap",
    usd: i === 2 ? null : Number((i * 1.37 + 0.42).toFixed(2)),
    qualifier: i % 5 === 1 ? "at-least" : i % 5 === 2 ? "estimated" : undefined,
  };
});
const MAX_WALL = Math.max(...RUNS.map((run) => run.wall ?? 0));

function Runs() {
  const [direction, setDirection] = useState<"asc" | "desc" | undefined>(undefined);
  const rows = direction ? [...RUNS].sort((a, b) => ((a.wall ?? -1) - (b.wall ?? -1)) * (direction === "asc" ? 1 : -1)) : RUNS;
  const columns: DataTableColumn<Run>[] = [
    { key: "run", header: "Run", primary: true, cell: (run) => <a href={`#${run.id}`}>{run.id}</a> },
    { key: "state", header: "Ending", nowrap: true, cell: (run) => <DataTableStatus status={run.state}>{run.word}</DataTableStatus> },
    { key: "wall", header: "Wall time", width: "12rem", sort: { direction, onSort: () => setDirection(direction === "desc" ? "asc" : direction === "asc" ? undefined : "desc") },
      cell: (run) => <DataTableBar value={run.wall} max={MAX_WALL}>{run.wall == null ? "—" : `${run.wall.toFixed(1)} h`}</DataTableBar> },
    { key: "tries", header: "Tries", align: "end", cell: (run) => run.tries ?? <span className="tangle-data-table-faint">—</span> },
    // A value of several nodes, as a product writes a rival or a check: a name, a figure, a date and a link.
    { key: "best", header: "Best check", cell: (run) => run.best.startsWith("passed") ? <>passed <b>contract</b> v2 <code>rc1</code> with a long qualifying note that has to wrap</> : run.best },
    { key: "usd", header: "API-equiv.", align: "end", cell: (run) => <DataTableMoney value={run.usd} qualifier={run.qualifier} unknown="API-equivalent not priced" /> },
  ];
  return <DataTable label="Runs" title="Runs" meta="$14.59 · $14.59 per step passed" columns={columns} rows={rows} rowKey={(run) => run.id}
    rowProps={(run, index) => ({ "data-run": run.id, ...(index === 1 ? { "aria-current": "true" as const } : {}) })} />;
}

// Read state: a table that opens before its rows arrive, then draws them in the place its skeleton held; and a table whose
// drawn rows stay while they are read again.
const READ_COLUMNS: DataTableColumn<Run>[] = [
  { key: "run", header: "Run", primary: true, cell: (run) => <a href={`#${run.id}`}>{run.id.slice(0, 24)}</a> },
  { key: "state", header: "Ending", nowrap: true, cell: (run) => <DataTableStatus status={run.state}>{run.word}</DataTableStatus> },
  { key: "tries", header: "Tries", align: "end", cell: (run) => run.tries ?? "—" },
  { key: "usd", header: "API-equiv.", align: "end", cell: (run) => <DataTableMoney value={run.usd} qualifier={run.qualifier} /> },
];

function QueuedRuns() {
  const [rows, setRows] = useState<Run[] | null>(null);
  return (
    <DataTable label="Queued runs" title="Queued runs" meta={rows ? `${rows.length} runs` : "reading"} columns={READ_COLUMNS} rows={rows ?? []}
      rowKey={(run) => run.id} loading={rows === null} empty="No runs yet"
      actions={<button type="button" onClick={() => setRows(RUNS.slice(1, 4))}>Finish reading</button>} />
  );
}

// The Lab's Boards table as it read on 2026-11-30, its worst rows: a number whose note is a sentence and a link, in a numeric
// column, beside the Status column, which must stay inside the card at desktop width (it was clipped at 1440 and 1512 px).
interface Standing { board: string; kind: string; published: string; rival: string; plain: string; disco: string; release: string; note: string | null; gap: string; state: string; word: string }
const STANDINGS: Standing[] = [
  { board: "Barnard-Steinerberger autocorrelation constant C_1c (lower bound)", kind: "live", published: "0.410378 arhancanli (Arhan Canli, Quantavane), prepared with Claude, 2026-11-10", rival: "none reported", plain: "—", disco: "1", release: "rc1", note: "4 of 21 tool calls reach the web, first webfetch https://zenodo.org/records/22020364", gap: "—", state: "failed", word: "Behind" },
  { board: "Circle Packing in a Square", kind: "live", published: "2.635983085 AlphaEvolve, 2026-03-24", rival: "AlphaEvolve 2.635983085 2026-03-24 · the record it ties is better than ShinkaEvolve's 2.635982839", plain: "2.622164749 300 s", disco: "2.635983085", release: "rc2", note: "no fetch in traces", gap: "+6.74e-14%", state: "done", word: "Ties" },
  { board: "Known n=3 superpermutation exhaustion certificate", kind: "control", published: "1 N. G. de Bruijn 1946; T. van Aardenne-Ehrenfest and N. G. de Bruijn 1951", rival: "AncientScience-Evolve 0.3808564037 2026-10-29", plain: "0.02373859119 300 s", disco: "1", release: "rc1", note: "2 of 28 tool calls reach the web, first webfetch https://arxiv.org/pdf/2506.03441", gap: "—", state: "stopped", word: "Not counted" },
];
function Standings() {
  const columns: DataTableColumn<Standing>[] = [
    { key: "board", header: "Board", primary: true, width: "22%", cell: (row) => <a href={`#${row.board}`}>{row.board}</a> },
    { key: "kind", header: "Kind", nowrap: true, cell: (row) => row.kind },
    { key: "published", header: "Published best", cell: (row) => row.published },
    { key: "rival", header: "Best rival", cell: (row) => row.rival },
    { key: "plain", header: "Plain solver", align: "end", cell: (row) => row.plain },
    { key: "disco", header: "Disco best", align: "end", cell: (row) => <><a href="#page">{row.disco}</a> <span className="tangle-data-table-faint">{row.release}</span>{row.note && <DataTableNote>{row.note}</DataTableNote>}</> },
    { key: "gap", header: "Gap", align: "end", cell: (row) => row.gap },
    { key: "status", header: "Status", nowrap: true, cell: (row) => <DataTableStatus status={row.state} data-status={row.state}>{row.word}</DataTableStatus> },
  ];
  return <DataTable label="Standings" title="Standings" meta="the Lab's widest rows" columns={columns} rows={STANDINGS} rowKey={(row) => row.board} />;
}

const BOARD_COLUMNS = ["Board", "Kind", "Published best", "Best rival", "Plain solver", "Disco best", "Gap", "Pressed", "Checker", "Updated"];

createRoot(document.getElementById("root")!).render(
  <>
  {/* As wide as the Lab's card: the viewport less 20 px a side (the body pads 16). */}
  <section style={{ margin: "0 4px 24px" }}><Standings /></section>
  <main style={{ display: "grid", gap: 24, maxWidth: 1200, margin: "0 auto" }}>
    <Runs />
    <DataTable label="Empty runs" title="Runs" meta="none yet" columns={[{ key: "run", header: "Run", primary: true, cell: () => null }, { key: "usd", header: "API-equiv.", align: "end", cell: () => null }]}
      rows={[]} rowKey={() => "none"} empty="No runs yet" />
    <DataTableFrame label="Boards" title="Boards" meta="85 boards" density="compact" style={{ ["--tangle-dt-font-small" as string]: "13px" }}>
      <thead><tr>{BOARD_COLUMNS.map((name) => <th key={name} scope="col" data-align={name === "Plain solver" || name === "Disco best" || name === "Gap" ? "end" : undefined}>{name}</th>)}</tr></thead>
      <tbody>{["Circle Packing in a Square", "Barnard-Steinerberger autocorrelation constant C_1c (lower bound)", "Covering design C(17,7,3)"].map((board) => (
        <tr key={board}>{BOARD_COLUMNS.map((name, i) => <td key={name} data-primary={i === 0 || undefined} data-align={i >= 4 && i <= 6 ? "end" : undefined}>{i === 0 ? board : i === 1 ? "live" : i >= 4 && i <= 6 ? "2.635983085" : "AlphaEvolve, 2026-03-24"}</td>)}</tr>
      ))}</tbody>
    </DataTableFrame>
    <QueuedRuns />
    <DataTable label="Recent runs" title="Recent runs" meta="reading again" columns={READ_COLUMNS} rows={RUNS.slice(4, 7)} rowKey={(run) => run.id} loading />
    <DataTableFrame label="Hours read" title="Hours" as="grid" loading>
      <div role="rowgroup"><div role="row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}><div role="columnheader">Run</div><div role="columnheader" data-align="end">Hours</div></div></div>
      <div role="rowgroup"><DataTableLoading as="grid" rows={3} columns={[{ primary: true }, { align: "end" }]} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 12 }} /></div>
    </DataTableFrame>
    <DataTableFrame label="Ledger" title="Ledger" as="grid">
      <div role="rowgroup"><div role="row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}><div role="columnheader">Run</div><div role="columnheader" data-align="end">Hours</div></div></div>
      <div role="rowgroup">{["27b", "27a", "26a"].map((id) => <div key={id} role="row" data-row="" data-state={id === "27a" ? "selected" : undefined} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 12 }}><div role="cell">{id}</div><div role="cell" data-align="end">1.8</div></div>)}</div>
    </DataTableFrame>
  </main>
  </>,
);
