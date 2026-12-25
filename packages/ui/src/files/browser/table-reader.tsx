import { useEffect, useState } from "react";
import { fileExtension } from "../file-format";
import { parseCsv } from "../file-preview";
import { FileControls } from "./file-controls";
import { LineIndex } from "./lines";
import type { ReaderProps } from "./readers";

const MANY = 500;
const cell = "h-9 max-w-[36ch] border-b border-border px-3 text-left align-top leading-9";
/** The first rows as a table, one line each. A press on a row shows all of it. The whole file is in its source view. */
export default function TableReader({ file, path, place, onPlace }: ReaderProps) {
  const [rows, setRows] = useState<string[][]>(), [more, setMore] = useState(false), [failed, setFailed] = useState<unknown>(), [open, setOpen] = useState<number>();
  useEffect(() => {
    let current = true;
    new LineIndex(file).lines(0, MANY + 2).then(({ rows }) => {
      if (!current) return;
      while (rows.length && !rows.at(-1)) rows.pop();
      setMore(rows.length > MANY + 1);
      const used = rows.slice(0, MANY + 1);
      setRows(fileExtension(path) === "tsv" ? used.map(row => row.split("\t")) : parseCsv(used.join("\n")));
    }, (error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; };
  }, [file, path]);
  if (failed) throw failed;
  if (!rows) return null;
  const [head = [], ...body] = rows;
  const number = head.map((_, at) => body.length > 0 && body.every(row => !row[at] || /^[-+]?[\d.,]+%?$/.test(row[at])));
  return <div ref={box => { if (box && place && !box.scrollTop) box.scrollTop = place; }} tabIndex={0} role="region" aria-label={path} className="h-full overflow-auto outline-hidden" onScroll={event => onPlace(event.currentTarget.scrollTop)}>
    <FileControls><span className="px-2 whitespace-nowrap text-muted-foreground tabular-nums @max-[640px]/files:hidden">{more ? "First " : ""}{body.length.toLocaleString()} rows</span></FileControls>
    <table className="border-separate border-spacing-0 tabular-nums">
      <thead><tr>{head.map((name, at) => <th key={at} scope="col" className={`${cell} sticky top-0 z-[1] truncate bg-card font-semibold first:left-0 first:z-[2] first:pl-4 ${number[at] ? "text-right!" : ""}`} title={name}>{name || `Column ${at + 1}`}</th>)}</tr></thead>
      <tbody>{body.map((row, line) => <tr key={line} className="group/row cursor-default" onClick={() => { if (getSelection()?.isCollapsed !== false) setOpen(open === line ? undefined : line); }}>
        {head.map((_, at) => <td key={at} className={`${cell} bg-card first:sticky first:left-0 first:pl-4 group-hover/row:bg-[color-mix(in_srgb,var(--accent-text)_6%,var(--files-paper))] ${open === line ? "py-1.5 leading-6! whitespace-pre-wrap [overflow-wrap:break-word]" : "truncate"} ${number[at] ? "text-right!" : ""}`}>{row[at] ?? ""}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}
