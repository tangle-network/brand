import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { Input } from "../primitives/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../primitives/select";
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
export function FileWorksheets({ sheets }: { sheets: readonly FileWorksheet[] }) {
  const [selected, select] = useState(0);
  const [query, search] = useState("");
  const index = selected < sheets.length ? selected : 0;
  const sheet = sheets[index];
  const term = query.trim().toLowerCase();
  const rows = sheet.rows.filter((row) =>
    !term || row.cells.some((value) => value.toLowerCase().includes(term)));

  return (
    <div className="@container/sheet flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <div className="grid shrink-0 gap-2 @[28rem]/sheet:grid-cols-2">
        {sheets.length > 1 ? (
          <Select value={String(index)} onValueChange={(value) => { select(Number(value)); search(""); }}>
            <SelectTrigger aria-label="Worksheet" className="min-w-0">
              <FileSpreadsheet className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate"><SelectValue /></span>
            </SelectTrigger>
            <SelectContent>
              {sheets.map((item, i) => <SelectItem key={i} value={String(i)}>{item.name}</SelectItem>)}
            </SelectContent>
          </Select>
        ) : (
          <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <FileSpreadsheet className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{sheet.name}</span>
          </p>
        )}
        <Input type="search" aria-label="Find in sheet" placeholder="Find in sheet"
          value={query} onChange={(event) => search(event.target.value)} />
      </div>
      {rows.length ? (
        <FileTable
          key={index + ":" + term}
          label={sheet.name}
          columns={["Row", ...sheet.columns]}
          rows={rows.map((row) => [String(row.number), ...row.cells])}
        />
      ) : (
        <p role="status" className="m-auto p-3 text-sm">{term ? "No matching rows" : "No visible values on this sheet"}</p>
      )}
      <p className="shrink-0 text-sm text-muted-foreground">
        {sheet.clipped && "Partial sheet · "}Saved values only. Open the original for formatting and formulas.
      </p>
    </div>
  );
}
