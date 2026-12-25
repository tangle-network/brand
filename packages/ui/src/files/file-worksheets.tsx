import { useId, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "../primitives/tabs";
import { Input } from "../primitives/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../primitives/select";
import { FileNotice, type RenderFileFrame } from "./file-card";
import { FileTable } from "./file-table";

export interface FileWorksheet {
  name: string;
  /** Labels or original column letters, in display order. */
  columns: readonly string[];
  /** A bounded set of visible rows. Keep the source numbers even when rows were omitted. */
  rows: readonly { number: number; cells: readonly string[] }[];
  /** Set when additional data exists outside this preview. */
  clipped?: boolean;
}

/** The host supplies saved values. The viewer never fetches a file or calculates a cell. */
export function FileWorksheets({ sheets, renderFrame }: { sheets: readonly FileWorksheet[]; renderFrame: RenderFileFrame }) {
  const panelId = useId();
  const [selected, select] = useState(0);
  const [query, search] = useState("");
  const index = selected < sheets.length ? selected : 0;
  const sheet = sheets[index];
  const term = query.trim().toLowerCase();
  const rows = sheet.rows.filter((row) =>
    !term || row.cells.some((value) => value.toLowerCase().includes(term)));

  const switchSheet = (value: string) => {
    select(Number(value));
    search("");
  };
  const controls = <>
    {sheets.length > 1 ? <>
      <Tabs value={String(index)} onValueChange={switchSheet} className="hidden @min-[40rem]:block">
        <TabsList aria-label="Worksheets">
          {sheets.map((item, i) => <TabsTrigger key={i} value={String(i)} aria-controls={panelId}>{item.name}</TabsTrigger>)}
        </TabsList>
      </Tabs>
      <Select value={String(index)} onValueChange={switchSheet}>
        <SelectTrigger aria-label="Worksheet" className="w-36 @min-[40rem]:hidden">
          <span className="min-w-0 flex-1 truncate"><SelectValue /></span>
        </SelectTrigger>
        <SelectContent>
          {sheets.map((item, i) => <SelectItem key={i} value={String(i)}>{item.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </> : <span className="flex items-center gap-2 text-sm">
      <FileSpreadsheet className="size-4" aria-hidden />{sheet.name}
    </span>}
    <Input className="w-32" type="search" aria-label="Find in sheet" placeholder="Find in sheet"
      value={query} onChange={(event) => search(event.target.value)} />
  </>;
  return renderFrame(
    <div id={panelId} role="tabpanel" aria-label={sheet.name} className="flex min-h-0 flex-1 flex-col gap-2">
      {rows.length ? (
        <FileTable
          key={index + ":" + term}
          label={sheet.name}
          columns={["Row", ...sheet.columns]}
          rows={rows.map((row) => [String(row.number), ...row.cells])}
        />
      ) : (
        <FileNotice>{term ? "No matching rows" : "No visible values on this sheet"}</FileNotice>
      )}
      <p className="shrink-0 px-4 pb-3 text-[length:calc(15px*var(--sheet-type,1))] text-muted-foreground">
        {sheet.clipped && "Partial sheet · "}Saved values only. Open the original for formatting and formulas.
      </p>
    </div>, controls
  );
}
