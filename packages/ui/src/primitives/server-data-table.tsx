"use client";

import * as React from "react";
import { Button } from "./button";
import { DataTable, type DataTableColumn, type DataTableProps } from "./data-table";
import { Input } from "./input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { cn } from "../lib/utils";

/**
 * `DataTable` for a list the server pages, sorts and filters. The caller holds one query, reads the rows it names and
 * passes them back with the server's total. The table draws the filters, the sortable headers and the page controls, and
 * asks for the next query. It never reorders or hides a row itself.
 */

/** What the server is asked for. */
export interface DataTableQuery {
  /** One-based. */
  page: number;
  pageSize: number;
  /** Undefined asks for the server's own order. */
  sort?: { key: string; direction: "asc" | "desc" };
  /** Values by column key. A filter that is not set has no entry. A date range is `from|to`, either side possibly empty. */
  filters: Readonly<Record<string, string>>;
}

export type DataTableFilter =
  | { type: "text"; placeholder?: string }
  | {
      type: "select";
      options: ReadonlyArray<{ value: string; label: string }>;
      /** The choice that clears the filter, e.g. "All types". */
      allLabel: string;
    }
  | { type: "date-range" };

export interface ServerDataTableColumn<Row> extends Omit<DataTableColumn<Row>, "sort" | "header"> {
  header: string;
  /** The header asks for this column descending, then ascending, then unsorted. */
  sortable?: boolean;
  filter?: DataTableFilter;
}

export interface ServerDataTableProps<Row> extends Omit<DataTableProps<Row>, "columns" | "toolbar" | "pager"> {
  columns: ReadonlyArray<ServerDataTableColumn<Row>>;
  /**
   * How many rows the query matches on the server, across every page. Pass `null` while the count is still being read:
   * the rows show at once, and Next works as long as the page is full.
   */
  total: number | null;
  query: DataTableQuery;
  onQueryChange: (next: DataTableQuery) => void;
  pageSizes?: readonly number[];
  /** Why the rows could not be read, with a way to try again. Shown in place of the empty state. */
  error?: React.ReactNode;
}

const PAGE_SIZES = [10, 25, 50, 100];

export function ServerDataTable<Row>({
  columns, total, query, onQueryChange, pageSizes = PAGE_SIZES, error, empty, actions, ...table
}: ServerDataTableProps<Row>) {
  const { page, pageSize, sort, filters } = query;
  const active = Object.keys(filters).length;
  // Any change but a page turn starts again at the first page.
  const change = (next: Partial<DataTableQuery>) => onQueryChange({ ...query, page: 1, ...next });
  const clear = () => change({ filters: {} });
  const setFilter = (key: string, value: string) => {
    const { [key]: _, ...rest } = filters;
    change({ filters: value ? { ...rest, [key]: value } : rest });
  };
  // Once a table has waited for its count, its page line keeps room for it, so nothing moves when it arrives.
  const late = React.useRef(false);
  if (total === null) late.current = true;
  const held = table.rows.length;
  const full = held >= pageSize;
  // A page with room left ends the list, so its rows say the count before the server does.
  const count = total ?? (!table.loading && !full && (held > 0 || page <= 1) ? (Math.max(1, page) - 1) * pageSize + held : null);
  // A full page can be the last one. Then Next leads past the end, where there is only the way back.
  const past = late.current && !table.loading && !error && held === 0 && page > 1 && (count === null || (page - 1) * pageSize >= count);
  const nextSort = (key: string): DataTableQuery["sort"] =>
    sort?.key !== key ? { key, direction: "desc" } : sort.direction === "desc" ? { key, direction: "asc" } : undefined;
  const controls = (kind: "text" | "choice") =>
    columns.flatMap(({ key, header, filter }) =>
      filter && (filter.type === "text") === (kind === "text")
        ? [<FilterControl key={key} header={header} filter={filter} value={filters[key] ?? ""} onChange={(value) => setFilter(key, value)} />]
        : [],
    );

  return (
    <DataTable<Row>
      {...table}
      columns={columns.map(({ sortable, filter, ...column }) => ({
        ...column,
        sort: sortable
          ? {
              direction: sort?.key === column.key ? sort.direction : undefined,
              onSort: () => change({ sort: nextSort(column.key) }),
              words: filter?.type === "date-range" ? { desc: "newest first", asc: "oldest first" } : column.align === "end" ? { desc: "highest first", asc: "lowest first" } : undefined,
            }
          : undefined,
      }))}
      actions={
        active > 0 ? (
          <>
            {actions}
            <Button type="button" variant="bare" className="text-muted-foreground text-sm underline hover:text-foreground" onClick={clear}>
              Clear {active} filter{active === 1 ? "" : "s"}
            </Button>
          </>
        ) : actions
      }
      toolbar={
        columns.some((column) => column.filter) ? (
          // Search grows into the room the other filters leave. When they do not all fit the card, they take the next line.
          <div className="flex flex-wrap items-center gap-2">
            {controls("text")}
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:max-w-full">{controls("choice")}</div>
          </div>
        ) : undefined
      }
      empty={
        table.loading ? empty : error ?? (past ? <span className="text-muted-foreground">There is nothing more to show.</span> : active > 0 ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <span>No results match these filters.</span>
            <Button type="button" variant="bare" className="text-[var(--accent-text)] text-sm underline hover:no-underline" onClick={clear}>
              Clear filters
            </Button>
          </div>
        ) : empty)
      }
      pager={<Pager query={query} count={count} full={full} past={past} late={late.current} loading={table.loading ?? false} pageSizes={pageSizes} change={change} />}
    />
  );
}

function Pager({ query: { page, pageSize }, count, full, past, late, loading, pageSizes, change }: {
  query: DataTableQuery;
  /** Null while nobody knows it. */
  count: number | null;
  full: boolean;
  past: boolean;
  late: boolean;
  loading: boolean;
  pageSizes: readonly number[];
  change: (next: Partial<DataTableQuery>) => void;
}) {
  const last = count === null ? null : Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(Math.max(1, page), past ? page : last ?? page);
  const from = ((current - 1) * pageSize + 1).toLocaleString();
  const to = Math.min(current * pageSize, count ?? Infinity).toLocaleString();
  // The query moves before its rows arrive, so the line keeps describing the rows on screen until they do.
  const shown = React.useRef("0 results");
  if (!loading) {
    if (past) shown.current = "No more results";
    else if (count === 0) shown.current = "0 results";
    else if (count !== null) shown.current = `${from}–${to} of ${count.toLocaleString()}`;
    else if (full) shown.current = `${from}–${to}`;
  }
  // Room for the count and for the last page to join: each as long as what this page shows, and never less than thousands need.
  const room = (text: string, least: number) => late ? { "--room": `${Math.max(least, text.length)}ch` } as React.CSSProperties : undefined;
  // A turn that cannot be taken stays focusable, so the last page does not drop the keyboard.
  const turn = (target: number, label: string) => {
    const disabled = loading || target < 1 || (target > current && (last === null ? !full : target > last));
    return (
      <Button type="button" variant="secondary" size="sm" className="aria-disabled:opacity-40" aria-disabled={disabled}
        onClick={() => { if (!disabled) change({ page: target }); }}>
        {label}
      </Button>
    );
  };
  return (
    <>
      {/* On a phone the count and the page size share the first line, and the turns have the second to themselves. */}
      <div role="status" aria-live="polite" className={cn("@max-[26rem]/tangle-data-table:grow @max-[26rem]/tangle-data-table:basis-[calc(100%-8.5rem)]", late && "tabular-nums @min-[26rem]/tangle-data-table:min-w-(--room)")} style={room(`${from}–${to} of ${to}`, 20)}>{shown.current}</div>
      <div className="flex items-center gap-2 @max-[26rem]/tangle-data-table:contents">
        <span className="flex items-center gap-1">
          Rows
          <Select value={String(pageSize)} onValueChange={(value) => change({ pageSize: Number(value) })}>
            <SelectTrigger size="compact" aria-label="Rows per page" className="w-[4.5rem]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {pageSizes.map((size) => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}
            </SelectContent>
          </Select>
        </span>
        {turn(last === null ? current - 1 : Math.min(current - 1, last), "← Prev")}
        <span className={cn("@max-[26rem]/tangle-data-table:min-w-0 @max-[26rem]/tangle-data-table:flex-1 @max-[26rem]/tangle-data-table:whitespace-nowrap @max-[26rem]/tangle-data-table:text-center", late && "text-center tabular-nums @min-[26rem]/tangle-data-table:min-w-(--room)")} style={room(`${current} / ${current}`, 8)}>{last === null || past ? current : <>{current} / {last}</>}</span>
        {turn(current + 1, "Next →")}
      </div>
    </>
  );
}

// Radix reserves the empty string for "nothing chosen", so the choice that clears a filter has a value of its own.
const ALL = "__all__";

function FilterControl({ header, filter, value, onChange }: {
  header: string;
  filter: DataTableFilter;
  value: string;
  onChange: (value: string) => void;
}) {
  if (filter.type === "text")
    return <TextFilter label={`Filter by ${header}`} placeholder={filter.placeholder ?? `Filter ${header}…`} value={value} onChange={onChange} />;
  if (filter.type === "select")
    return (
      <div className="w-full sm:w-44">
        <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : next)}>
          <SelectTrigger size="compact" aria-label={`Filter by ${header}`}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{filter.allLabel}</SelectItem>
            {filter.options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    );
  const [from = "", to = ""] = value.split("|");
  const day = (edge: string, current: string, next: (value: string) => string) => (
    <Input type="date" aria-label={`${header} ${edge}`} value={current} className="min-w-0 px-2.5 py-1 sm:w-[9.25rem]"
      onChange={(event) => { const range = next(event.target.value); onChange(range === "|" ? "" : range); }} />
  );
  return (
    <div className="flex w-full items-center gap-1 text-sm sm:w-auto">
      {day("from", from, (start) => `${start}|${to}`)}
      <span aria-hidden="true" className="text-muted-foreground">→</span>
      {day("to", to, (end) => `${from}|${end}`)}
    </div>
  );
}

/** Asks the server once the words are finished: on Enter, or when the field loses focus. Escape clears it. */
function TextFilter({ label, placeholder, value, onChange }: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const input = React.useRef<HTMLInputElement>(null);
  const [draft, setDraft] = React.useState(value);
  // A filter cleared from outside empties the field, unless somebody is typing in it.
  React.useEffect(() => {
    if (document.activeElement !== input.current) setDraft(value);
  }, [value]);
  const commit = (next: string) => {
    setDraft(next);
    if (next !== value) onChange(next);
  };
  return (
    <div className="w-full sm:w-auto sm:min-w-[10rem] sm:flex-1">
      <Input ref={input} type="text" aria-label={label} placeholder={placeholder} value={draft} className="min-w-0 px-2.5 py-1"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => commit(draft)}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit(draft);
          if (event.key === "Escape") commit("");
        }} />
    </div>
  );
}
