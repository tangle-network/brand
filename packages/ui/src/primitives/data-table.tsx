"use client";

import { ChevronDown } from "lucide-react";
import * as React from "react";
import { dataTablePresentation as part } from "../presentation";
import { cn } from "../lib/utils";
import { formatCost } from "../utils/format";
import { runStatus, statusMeta, type RunStatus } from "../run/status-meta";
import { Button } from "./button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "./dropdown-menu";

/**
 * A table of records on its own card: header, rows, hover, density, numbers aligned on their digits, and cells for a
 * state, a value's note, a bar, money, no rows and rows still being read. `styles/presentation.css` owns every value, so a Hono page that writes
 * `dataTablePresentation` renders the same table. Under 40rem of its own width a `stack` table shows each row as a block
 * of label and value pairs; a `scroll` table scrolls inside its named region instead.
 */

export type DataTableDensity = "default" | "compact";
/** Attributes for the table element, `data-*` included. */
export type DataTableElementProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & { [key: `data-${string}`]: string | number | boolean | undefined };
export type DataTableLayout = "stack" | "scroll";

export interface DataTableColumn<Row> {
  /** Stable column id; also the cell's `data-column`. */
  key: string;
  header: React.ReactNode;
  cell: (row: Row, index: number) => React.ReactNode;
  /** `end` for numbers, money and durations: right-aligned on tabular digits. */
  align?: "start" | "end" | "center";
  /** The row's title when it stacks; written once, usually the first column. */
  primary?: boolean;
  /** The column's name beside each value when the row stacks. Defaults to `header` when that is a string. */
  label?: string;
  /** Column width as CSS, e.g. `"8rem"` or `"30%"`. */
  width?: string;
  /** Keep the cell on one line. Numbers (`align: "end"`) already do; a `DataTableNote` in the cell still wraps. */
  nowrap?: boolean;
  /** A controlled sort: the caller keeps the row order. A stacked table has no headings, so it offers the same sorts in a
   * menu, where `words` says what each direction means, such as "newest first". */
  sort?: { direction?: "asc" | "desc"; onSort: () => void; label?: string; words?: { asc: string; desc: string } };
  className?: string;
  headerClassName?: string;
}

interface FrameOptions {
  /** The table's accessible name; also the scroll region's name. */
  label: string;
  /** A visible title above the table, inside its card. */
  title?: React.ReactNode;
  /** A short line beside the title: a count, a total, when it was read. */
  meta?: React.ReactNode;
  /** Controls at the end of the title row. */
  actions?: React.ReactNode;
  /** Controls on their own line under the title row, such as filters. */
  toolbar?: React.ReactNode;
  /** A line under the table, such as page controls. */
  pager?: React.ReactNode;
  density?: DataTableDensity;
  layout?: DataTableLayout;
  /** `none` drops the card when the table already sits on one. */
  surface?: "card" | "none";
  /** Heading level of `title`. */
  titleAs?: "h2" | "h3" | "h4";
  /**
   * Rows are being read. The card keeps its title and header, marks its table body busy, and draws a progress line
   * along its top edge; rows already drawn stay readable. A `DataTable` with no rows yet shows skeleton rows in place of its
   * empty state; a frame's caller writes `DataTableLoading` in its `<tbody>`. Pass `false` once read, not `undefined`, so the
   * table's live region stays in place.
   */
  loading?: boolean;
}

export interface DataTableFrameProps
  extends FrameOptions,
    Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "children"> {
  /** `<thead>`, `<tbody>` and `<tfoot>` of the table, or an ARIA table's row groups when `as="grid"`. */
  children: React.ReactNode;
  /** Attributes for the `<table>` (or the ARIA table element). */
  tableProps?: DataTableElementProps;
  /** A div with `role="table"` instead of a native table, for a virtual list of rows that carry `data-row`. */
  as?: "table" | "grid";
  /** Controls on their own line under the toolbar, shown only while the table is stacked. */
  stackedToolbar?: React.ReactNode;
  /** The scrolling element, for a virtual list that measures it. */
  scrollRef?: React.Ref<HTMLDivElement>;
}

function FrameHead({ title, meta, actions, toolbar, stackedToolbar, titleAs: Title = "h3" }: Pick<DataTableFrameProps, "title" | "meta" | "actions" | "toolbar" | "stackedToolbar" | "titleAs">) {
  const bare = title == null && meta == null && actions == null && toolbar == null;
  if (bare && stackedToolbar == null) return null;
  return (
    <div className={part.head} data-stacked-only={bare || undefined}>
      {title != null && <Title className={part.title}>{title}</Title>}
      {meta != null && <p className={part.meta}>{meta}</p>}
      {actions != null && <div className={part.actions}>{actions}</div>}
      {toolbar != null && <div className={part.toolbar}>{toolbar}</div>}
      {stackedToolbar != null && <div className={part.stackedToolbar}>{stackedToolbar}</div>}
    </div>
  );
}

/** The card, its title row and the named scroll region around a table the caller writes in native elements. */
const DataTableFrame = React.forwardRef<HTMLDivElement, DataTableFrameProps>(
  (
    {
      label, title, meta, actions, toolbar, pager, density = "default", layout = "scroll", surface = "card", titleAs, loading,
      children, tableProps, as = "table", stackedToolbar, scrollRef, className, ...props
    },
    ref,
  ) => {
    const { className: tableClassName, ...tableAttributes } = tableProps ?? {};
    // A native table scrolls inside a named region. An ARIA table (a virtual list) is its own focusable scroller, so the
    // element a reader reaches as the table is the one the keyboard scrolls.
    const body =
      as === "grid" ? (
        <div
          ref={scrollRef}
          role="table"
          aria-label={label}
          aria-busy={loading || undefined}
          tabIndex={0}
          className={cn(part.scroll, part.table, tableClassName)}
          {...(tableAttributes as React.HTMLAttributes<HTMLDivElement>)}
        >
          {children}
        </div>
      ) : (
        <div ref={scrollRef} className={part.scroll} role="region" aria-label={label} aria-busy={loading || undefined} tabIndex={0}>
          <table aria-label={label} className={cn(part.table, tableClassName)} {...(tableAttributes as React.TableHTMLAttributes<HTMLTableElement>)}>
            {children}
          </table>
        </div>
      );
    return (
      <div
        ref={ref}
        data-slot="data-table"
        data-density={density}
        data-layout={layout}
        data-surface={surface}
        data-loading={loading || undefined}
        className={cn(part.root, className)}
        {...props}
      >
        <FrameHead title={title} meta={meta} actions={actions} toolbar={toolbar} stackedToolbar={stackedToolbar} titleAs={titleAs} />
        {body}
        {pager != null && <div className={part.pager}>{pager}</div>}
        {/* A table that reads its rows (`loading` given, true or false) keeps one live region, present before it speaks and
            outside the busy table body (a reader may hold a busy subtree's changes until it settles), so the read start is
            heard; a table that never loads adds none. */}
        {loading !== undefined && (
          <span role="status" className={part.srOnly}>
            {loading ? `Loading ${label}` : ""}
          </span>
        )}
      </div>
    );
  },
);
DataTableFrame.displayName = "DataTableFrame";

/** Rows that open onto a full-width detail row, from a toggle in a leading column. */
export interface DataTableExpand<Row> {
  render: (row: Row) => React.ReactNode;
  /** The accessible name of a row's toggle. */
  label: (row: Row) => string;
  /** A row this refuses has no toggle. Every row opens by default. */
  can?: (row: Row) => boolean;
}

/** Rows under a heading for the group they belong to, such as a day and its total. */
export interface DataTableGroup<Row> {
  /** The group a row belongs to. A heading starts wherever this changes, so rows come ordered by group; leave `group` out
   * while a sort scatters them. */
  by: (row: Row) => string;
  /** A group's heading, from the first of its rows shown. */
  heading: (first: Row) => DataTableGroupHeading;
}

export interface DataTableGroupHeading {
  title: React.ReactNode;
  /** Values under their columns, by column key, such as the group's total; the title has the first column. They describe
   * the whole group. The table adds nothing up, and a page can hold only part of a group, so a server-paged total comes
   * from the server. */
  cells?: Readonly<Record<string, React.ReactNode>>;
  /** How many rows the whole group has. When fewer are shown the heading says so ("3 of 12 shown"), so its total is not
   * read as theirs. */
  count?: number;
}

export interface DataTableProps<Row> extends FrameOptions, Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "children"> {
  /** Attributes for the `<table>`. */
  tableProps?: DataTableElementProps;
  columns: ReadonlyArray<DataTableColumn<Row> | false | null | undefined>;
  rows: ReadonlyArray<Row>;
  rowKey: (row: Row, index: number) => React.Key;
  /** Attributes for a row: `aria-current` for the open one, `data-href` with `onClick` for a row that opens a page. */
  rowProps?: (row: Row, index: number) => React.HTMLAttributes<HTMLTableRowElement> & { [key: `data-${string}`]: string | number | boolean | undefined };
  /** Shown in place of rows when there are none. A string becomes the empty state's title. */
  empty?: React.ReactNode;
  expand?: DataTableExpand<Row>;
  group?: DataTableGroup<Row>;
  /** Skeleton rows drawn while `loading` and no rows are read yet; 5 by default. With 0, `empty` stands in for them. */
  loadingRows?: number;
  /** A `<tfoot>` row, such as totals; one node per column or one spanning node. */
  footer?: React.ReactNode;
}

const sortGlyph = (direction?: "asc" | "desc") => (direction === "asc" ? "↑" : direction === "desc" ? "↓" : "↕");
const ariaSort = (direction?: "asc" | "desc") => (direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none");

const columnLabel = <Row,>(column: DataTableColumn<Row>) => column.label ?? (typeof column.header === "string" ? column.header : undefined);

/** The headings' sorts in one menu, for a stacked table: a choice does what a press on that heading does. */
function SortMenu<Row>({ columns }: { columns: ReadonlyArray<DataTableColumn<Row>> }) {
  const sortable = columns.filter((column) => column.sort);
  if (sortable.length === 0) return null;
  const sorted = sortable.find((column) => column.sort?.direction);
  const name = (column: DataTableColumn<Row>) => columnLabel(column) ?? column.sort?.label ?? column.key;
  const { direction, words } = sorted?.sort ?? {};
  const order = sorted && direction && `${name(sorted)}, ${words?.[direction] ?? ariaSort(direction)}`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="secondary" size="compact" className="max-w-full">
          <span className="truncate">{order ? `Sort: ${order}` : "Sort"}</span>
          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" aria-label="Sort">
        <DropdownMenuRadioGroup value={sorted?.key ?? ""} onValueChange={(key) => sortable.find((column) => column.key === key)?.sort?.onSort()}>
          {sortable.map((column) => (
            <DropdownMenuRadioItem key={column.key} value={column.key}>{column === sorted ? order : name(column)}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A group's heading row: its title spans the columns before the first value, so each value sits under its own column. */
function GroupHeading<Row>({ id, title, cells = {}, count, shown, columns, lead }: DataTableGroupHeading & {
  id: string;
  shown: number;
  columns: ReadonlyArray<DataTableColumn<Row>>;
  /** Columns before the first of `columns`, such as the toggle's. */
  lead: number;
}) {
  const first = columns.findIndex((column, index) => index > 0 && column.key in cells);
  const titled = first === -1 ? columns.length : first;
  return (
    <tr role="row" className={part.group}>
      <th role="rowheader" scope="rowgroup" id={id} colSpan={titled + lead}>
        {title}
        {count !== undefined && shown < count && <> <span className={part.meta}>{shown.toLocaleString()} of {count.toLocaleString()} shown</span></>}
      </th>
      {columns.slice(titled).map((column) => (
        <td key={column.key} role="cell" data-column={column.key} data-label={columnLabel(column)} data-align={column.align === "start" ? undefined : column.align}>
          {cells[column.key]}
        </td>
      ))}
    </tr>
  );
}

/** A table of records from its columns and rows. Rows stack under 40rem unless `layout="scroll"`. */
function DataTable<Row>({ columns: given, rows, rowKey, rowProps, empty, expand, group, loadingRows = 5, footer, layout = "stack", ...frame }: DataTableProps<Row>) {
  const columns = given.filter((column): column is DataTableColumn<Row> => Boolean(column));
  const hasWidths = columns.some((column) => column.width);
  const span = columns.length + (expand ? 1 : 0);
  const detailId = React.useId();
  const [open, setOpen] = React.useState<ReadonlySet<React.Key>>(() => new Set());
  const toggle = (key: React.Key) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const drawRow = (row: Row, index: number) => {
    const key = rowKey(row, index);
    const canOpen = expand !== undefined && (expand.can?.(row) ?? true);
    const isOpen = canOpen && open.has(key);
    const id = `${detailId}-${index}`;
    return (
      <React.Fragment key={key}>
        <tr role="row" data-opens={expand ? "" : undefined} {...rowProps?.(row, index)}>
          {expand && (
            <td role="cell" data-toggle="">
              {canOpen && (
                <button
                  type="button"
                  className={part.toggle}
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? id : undefined}
                  aria-label={expand.label(row)}
                  onClick={() => toggle(key)}
                >
                  <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
                </button>
              )}
            </td>
          )}
          {columns.map((column) => (
            <td
              key={column.key}
              role="cell"
              data-column={column.key}
              data-label={column.primary ? undefined : columnLabel(column)}
              data-align={column.align === "start" ? undefined : column.align}
              data-primary={column.primary || undefined}
              data-nowrap={column.nowrap || undefined}
              className={column.className}
            >
              {column.cell(row, index)}
            </td>
          ))}
        </tr>
        {isOpen && (
          <tr role="row" id={id} className={part.detail}>
            <td role="cell" colSpan={span}>{expand?.render(row)}</td>
          </tr>
        )}
      </React.Fragment>
    );
  };
  // Runs of neighbouring rows with one key, each with the index its first row has in `rows`.
  const groups: Array<{ key: string; start: number; rows: Row[] }> = [];
  if (group)
    rows.forEach((row, index) => {
      const key = group.by(row);
      const last = groups[groups.length - 1];
      if (last?.key === key) last.rows.push(row);
      else groups.push({ key, start: index, rows: [row] });
    });
  return (
    // Explicit roles: a stacked row is display:block, and browsers drop a table's implicit roles with its display.
    <DataTableFrame layout={layout} stackedToolbar={layout === "stack" && columns.some((column) => column.sort) ? <SortMenu columns={columns} /> : undefined} {...frame} tableProps={{ role: "table", ...frame.tableProps }}>
      {hasWidths && (
        <colgroup>
          {expand && <col />}
          {columns.map((column) => (
            <col key={column.key} style={column.width ? { width: column.width } : undefined} />
          ))}
        </colgroup>
      )}
      <thead role="rowgroup">
        <tr role="row">
          {expand && (
            <th role="columnheader" scope="col" data-toggle="">
              <span className={part.srOnly}>Details</span>
            </th>
          )}
          {columns.map((column) => (
            <th
              key={column.key}
              role="columnheader"
              scope="col"
              data-column={column.key}
              data-align={column.align === "start" ? undefined : column.align}
              aria-sort={column.sort ? ariaSort(column.sort.direction) : undefined}
              aria-label={column.sort ? columnLabel(column) : undefined}
              className={column.headerClassName}
            >
              {column.sort ? (
                <button
                  type="button"
                  onClick={column.sort.onSort}
                  aria-label={column.sort.label ?? (typeof column.header === "string" ? `Sort by ${column.header}` : undefined)}
                >
                  {column.header}
                  <span aria-hidden="true">{sortGlyph(column.sort.direction)}</span>
                </button>
              ) : (
                column.header
              )}
            </th>
          ))}
        </tr>
      </thead>
      {groups.length > 0 ? (
        // A row group each, so its heading is read with every row under it.
        groups.map(({ key, start, rows: members }) => (
          <tbody key={`${key}-${start}`} role="rowgroup" aria-labelledby={`${detailId}-group-${start}`}>
            <GroupHeading id={`${detailId}-group-${start}`} columns={columns} lead={span - columns.length} shown={members.length} {...group!.heading(members[0]!)} />
            {members.map((row, offset) => drawRow(row, start + offset))}
          </tbody>
        ))
      ) : (
        <tbody role="rowgroup">
          {rows.length === 0 && frame.loading && loadingRows > 0 ? (
            <DataTableLoading
              rows={loadingRows}
              columns={[
                ...(expand ? [{ toggle: true }] : []),
                ...columns.map((column) => ({
                  align: column.align,
                  primary: column.primary,
                  label: column.primary ? undefined : columnLabel(column),
                })),
              ]}
            />
          ) : rows.length === 0 ? (
            <DataTableEmpty colSpan={span} {...(typeof empty === "string" || empty == null ? { title: (empty as string | undefined) ?? "Nothing here yet" } : { children: empty })} />
          ) : (
            rows.map(drawRow)
          )}
        </tbody>
      )}
      {footer != null && <tfoot>{footer}</tfoot>}
    </DataTableFrame>
  );
}

export interface DataTableStatusProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Any run or job state: running, live, queued, done, passed, failed, cancelled, … (`runStatus` names each once). */
  status: RunStatus | (string & {});
  /** The product's word for the state; the canonical word (`statusMeta`) when omitted. */
  children?: React.ReactNode;
}

/** A state as its own glyph and ink beside its word: Running, Done, Failed, Stopped, Skipped and Waiting never share a mark. */
const DataTableStatus = React.forwardRef<HTMLSpanElement, DataTableStatusProps>(({ status, children, className, ...props }, ref) => {
  const key = runStatus(status);
  const { label, icon: Icon } = statusMeta(key);
  return (
    <span ref={ref} data-run-status={key} className={cn(part.status, className)} {...props}>
      <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
      <span>{children ?? label}</span>
    </span>
  );
});
DataTableStatus.displayName = "DataTableStatus";

export type DataTableNoteProps = React.HTMLAttributes<HTMLSpanElement>;

/** A value's note on its own line under it: a release, a reason, a link. It wraps, in a numeric column too, so a sentence
 * beside a number never widens the table past its card (an end-aligned cell otherwise keeps everything on one line). */
const DataTableNote = React.forwardRef<HTMLSpanElement, DataTableNoteProps>(({ className, ...props }, ref) => (
  <span ref={ref} className={cn(part.note, className)} {...props} />
));
DataTableNote.displayName = "DataTableNote";

export interface DataTableBarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The row's value; null draws an empty track. */
  value: number | null | undefined;
  /** The column's largest value, so bars compare across rows. */
  max: number;
  /** The value as printed beside the bar, e.g. `"1.8 h"`. */
  children?: React.ReactNode;
  tone?: "accent" | "success" | "danger" | "warning" | "neutral";
}

/** A quantity drawn against the column's largest, with its printed value. */
const DataTableBar = React.forwardRef<HTMLSpanElement, DataTableBarProps>(({ value, max, children, tone = "accent", className, style, ...props }, ref) => {
  const share = value != null && Number.isFinite(value) && max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <span
      ref={ref}
      className={cn(part.bar, className)}
      data-tone={tone === "accent" ? undefined : tone}
      style={{ ...style, ["--tangle-dt-bar" as string]: `${(share * 100).toFixed(2)}%` }}
      {...props}
    >
      <span className={part.barTrack} aria-hidden="true">
        <span className={part.barFill} data-empty={share === 0 || undefined} />
      </span>
      {children != null && <span className={part.barValue}>{children}</span>}
    </span>
  );
});
DataTableBar.displayName = "DataTableBar";

export interface DataTableMoneyProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** US dollars; null or undefined is unknown and prints a dash, never a zero. */
  value: number | null | undefined;
  /** `at-least` prints ≥ (a lower bound), `estimated` prints ≈. */
  qualifier?: "at-least" | "estimated";
  /** Why the value is unknown, as the dash's title and its accessible text. */
  unknown?: string;
}

/** Dollars as `formatCost` writes them, on tabular digits, with a bound or estimate marked and unknown kept apart from zero. */
const DataTableMoney = React.forwardRef<HTMLSpanElement, DataTableMoneyProps>(({ value, qualifier, unknown = "Not priced", className, title, ...props }, ref) => {
  if (value == null || !Number.isFinite(value) || value < 0) {
    return (
      <span ref={ref} className={cn(part.money, className)} data-unknown="" title={title ?? unknown} {...props}>
        <span aria-hidden="true">—</span>
        <span className={part.srOnly}>{unknown}</span>
      </span>
    );
  }
  const text = formatCost(value);
  const mark = qualifier === "at-least" ? "≥" : qualifier === "estimated" ? "≈" : null;
  return (
    <span
      ref={ref}
      className={cn(part.money, className)}
      title={title ?? (qualifier === "at-least" ? `at least ${text}` : qualifier === "estimated" ? `about ${text}` : undefined)}
      {...props}
    >
      {mark && <span className={part.moneyMark} aria-hidden="true">{mark}</span>}
      {text}
    </span>
  );
});
DataTableMoney.displayName = "DataTableMoney";

export interface DataTableEmptyProps extends Omit<React.HTMLAttributes<HTMLTableRowElement>, "title"> {
  colSpan: number;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

/** The one row a table shows when it has none: what would be here, and what to do. */
const DataTableEmpty = React.forwardRef<HTMLTableRowElement, DataTableEmptyProps>(({ colSpan, title, description, action, children, className, ...props }, ref) => (
  <tr ref={ref} className={cn(part.empty, className)} {...props}>
    <td colSpan={colSpan}>
      {children ?? (
        <>
          {title != null && <p className={part.emptyTitle}>{title}</p>}
          {description != null && <p className={part.emptyDescription}>{description}</p>}
          {action != null && <div className={part.emptyAction}>{action}</div>}
        </>
      )}
    </td>
  </tr>
));
DataTableEmpty.displayName = "DataTableEmpty";

export interface DataTableLoadingColumn {
  align?: "start" | "end" | "center";
  /** The column's name beside the skeleton when rows stack. */
  label?: string;
  /** The row's title when it stacks. */
  primary?: boolean;
  /** The column a row's toggle sits in: it holds its place and draws no bar. */
  toggle?: boolean;
}

export interface DataTableLoadingProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** The column count, or each column's alignment and stacked label, so a skeleton sits where its value will. */
  columns: number | ReadonlyArray<DataTableLoadingColumn>;
  /** Skeleton rows; 5 by default. */
  rows?: number;
  /** `grid` writes `data-row` divs for a frame with `as="grid"`; `className` and `style` go on each row, so a grid row's
   * column template applies to its skeleton too. */
  as?: "table" | "grid";
}

// Lengths a value might have, cycled so neighbouring rows and columns differ without changing between renders.
const SKELETON_WIDTHS = [72, 48, 60, 84, 40, 66, 54, 78];

/** Rows still being read: a bar where each value will sit, numbers at the end, hidden from assistive tech (the frame's
 * `loading` speaks for them). */
function DataTableLoading({ columns, rows = 5, as = "table", className, ...props }: DataTableLoadingProps) {
  const shape: ReadonlyArray<DataTableLoadingColumn> =
    typeof columns === "number" ? Array.from({ length: columns }, (_, index) => ({ primary: index === 0 })) : columns;
  const Row = as === "grid" ? "div" : "tr";
  const Cell = as === "grid" ? "div" : "td";
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <Row
          key={row}
          aria-hidden="true"
          data-row={as === "grid" ? "" : undefined}
          data-opens={shape.some((column) => column.toggle) ? "" : undefined}
          role={as === "grid" ? "row" : undefined}
          className={cn(part.loading, className)}
          {...props}
        >
          {shape.map((column, index) => (
            <Cell
              key={index}
              role={as === "grid" ? "cell" : undefined}
              data-align={column.align === "start" ? undefined : column.align}
              data-label={column.primary ? undefined : column.label}
              data-primary={column.primary || undefined}
              data-toggle={column.toggle ? "" : undefined}
            >
              {!column.toggle && (
                <span
                  className={part.skeleton}
                  style={{ ["--tangle-dt-skeleton" as string]: `${SKELETON_WIDTHS[(row * 3 + index * 5) % SKELETON_WIDTHS.length]}%` }}
                />
              )}
            </Cell>
          ))}
        </Row>
      ))}
    </>
  );
}

export { DataTable, DataTableFrame, DataTableStatus, DataTableNote, DataTableBar, DataTableMoney, DataTableEmpty, DataTableLoading };
