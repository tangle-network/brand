import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { ExtraProps } from "react-markdown";
import { CopyButton } from "./code-block";
import { focusRingInset } from "../lib/focus";
import { cn } from "../lib/utils";

type Element = NonNullable<ExtraProps["node"]>;
type ElementContent = Element["children"][number];

/** The units people write after a figure. */
const UNIT = [
  "%|[kKmMbB]|bn|x|×|pp|°[CF]?",
  "[nµμm]s|s|secs?|seconds?|min|mins|minutes?|h|hrs?|hours?|d|days?|w|wks?|weeks?|months?|y|yrs?|years?",
  "[kKMGTP]?i?B|bytes?|bits?|[kKMGT]?bps|[kMG]?Hz|px|pt|rem|em",
  "[cmk]?m|[mk]?g|[kMG]?Wh?|m?[AV]|[kM]?tok|tokens?|fps|rpm|dB",
  "rows?|lines?|files?|calls?|requests?|runs?|users?|times",
].join("|");
/** A figure: optional sign or currency, digits with separators, an optional unit, and again for "1 h 20 min". */
const NUMERIC_CELL = new RegExp(`^[(]?[<>≤≥~≈]?\\s?[-+−]?\\s?[$€£¥₹]?\\s?\\d[\\d,_ ]*(?:\\.\\d+)?\\s?(?:(?:${UNIT})(?:/(?:s|min|h|day))?)?(?:\\s\\d+\\s?(?:${UNIT}))*[)]?$`);

/** A number with its unit, which stay on one line together. */
const MEASURE = new RegExp(`((?:[<>≤≥~≈+−$€£¥₹-]\\s?)*\\d[\\d,._]*\\s(?:${UNIT})(?:/(?:s|min|h|day))?(?![\\w°%]))`);

/** The text of a hast subtree, as a reader sees it. */
function textOf(node: ElementContent | Element): string {
  if (node.type === "text") return node.value;
  if (node.type !== "element") return "";
  return node.children.map(textOf).join("");
}

type Align = "left" | "center" | "right";

function rowsOf(table: Element): { header: string[][]; body: string[][]; aligns: (Align | undefined)[] } {
  const header: string[][] = [];
  const body: string[][] = [];
  /** What the author asked of each column, as `---:` does. */
  const aligns: (Align | undefined)[] = [];
  const visit = (element: Element, inHead: boolean) => {
    for (const child of element.children) {
      if (child.type !== "element") continue;
      if (child.tagName === "tr") {
        const cells = child.children
          .filter((cell): cell is Element => cell.type === "element" && (cell.tagName === "th" || cell.tagName === "td"))
          .map((cell, column) => {
            const align = cell.properties?.align;
            if (align === "left" || align === "center" || align === "right") aligns[column] ??= align;
            return textOf(cell).replace(/\s+/g, " ").trim();
          });
        (inHead ? header : body).push(cells);
      } else {
        visit(child, inHead || child.tagName === "thead");
      }
    }
  };
  visit(table, false);
  return { header, body, aligns };
}

/** A column is numeric when every non-empty body cell is a figure. */
export function numericColumns(body: string[][]): boolean[] {
  return columnsOf([], body).map(({ figure }) => figure);
}

/** Text this long wraps, and its column takes the width the others leave. */
const LONG_TEXT = 32;
/** Longer words, such as file paths, may break. */
const LONG_WORD = 14;
/** A line this many characters wide reads well. A longer cell keeps it as `min-w-[20ch]`. */
const READABLE_TEXT = 20;
/** A table this few pixels too wide keeps its narrow columns, or it would scroll far for a little. */
const NEARLY_FITS = 16;

interface Column {
  /** Every non-empty body cell is a figure. */
  figure: boolean;
  /** The side its heading and its cells both stand on: the author's, or right for figures. */
  align: Align;
  /** A word is too long to hold a column open for. */
  breaks: boolean;
  /** The length of its longest cell. */
  text: number;
}

const longest = (texts: string[]) => texts.reduce((most, text) => Math.max(most, text.length), 0);

function columnsOf(header: string[][], body: string[][], aligns: (Align | undefined)[] = []): Column[] {
  const count = [...header, ...body].reduce((most, row) => Math.max(most, row.length), 0);
  return Array.from({ length: count }, (_, column) => {
    const cells = body.map((row) => row[column] ?? "").filter(Boolean);
    const figure = cells.length > 0 && cells.every((cell) => NUMERIC_CELL.test(cell));
    return {
      figure,
      align: aligns[column] ?? (figure ? "right" : "left"),
      breaks: longest(cells.flatMap((cell) => cell.split(/[\s/-]+/))) > LONG_WORD,
      text: longest(cells),
    };
  });
}

/**
 * The grid tracks that share a table's width. No column is narrower than its
 * longest word. Short text stays on one line while that takes no more than an
 * equal share, and long text gets the rest, by its length. More than four
 * columns scroll on a phone anyway, so their text keeps a readable width. In a
 * table that `scrolls`, the cells say how wide their text stays (`READABLE`).
 */
function gridTracks(columns: Column[], scrolls = false): string {
  const isLong = ({ breaks, text }: Column) => breaks || text > LONG_TEXT;
  return columns.map((column) => {
    if (scrolls && !column.figure) return `minmax(min-content, ${Math.min(column.text, 80) + 3}fr)`;
    if (columns.some(isLong) && !isLong(column)) return `fit-content(${100 / columns.length}%)`;
    const least = column.breaks || (columns.length > 4 && column.text > 16) ? "12ch" : "min-content";
    return `minmax(${least}, ${Math.min(column.text, 80) + 3}fr)`;
  }).join(" ");
}

function csvCell(value: string): string {
  // A spreadsheet runs a leading = + - @ as a formula unless the cell is a figure.
  const safe = /^[=+\-@\t\r]/.test(value) && !NUMERIC_CELL.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) || safe !== safe.trim() ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** RFC 4180 CSV of a rendered Markdown table, header first. */
export function tableCsv(rows: string[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

// Markdown wraps its output in `.tangle-prose`, and a consumer may ship an
// older, unlayered copy of those rules (display: block on tables, cell
// borders, left-aligned headers). Unlayered rules beat layered utilities at
// any specificity, so these scoped overrides are important.
const PROSE_TABLE = "[.tangle-prose_&]:grid! [.tangle-prose_&]:m-0! [.tangle-prose_&]:overflow-visible! [.tangle-prose_&]:text-sm!";
const PROSE_CELL = "[.tangle-prose_&]:px-3! [.tangle-prose_&]:py-2! [.tangle-prose_&]:border-t-0! [.tangle-prose_&]:border-l-0!";

// Every row takes the table's own tracks, and the gap between columns gives way
// on a phone. Set here, so a consumer's own table around these rows is not a grid.
const GRID = [
  "grid w-full grid-cols-[var(--fitting)] data-[scrolls]:grid-cols-[var(--scrolling)]",
  "[&_:is(thead,tbody,tr)]:col-span-full [&_:is(thead,tbody,tr)]:grid [&_:is(thead,tbody,tr)]:grid-cols-subgrid",
  "[&_tr]:border-b [&_tr]:border-border/60 [&_tr]:px-3 [&_thead_tr]:border-border [&_tbody>tr:last-child]:border-b-0 [.tangle-prose_&_thead]:border-b-0!",
  "[&[data-markdown-table]_:is(th,td)]:border-b-0! [&[data-markdown-table]_:is(th,td)]:px-0! [&_code]:[overflow-wrap:inherit]",
].join(" ");
/** Four columns or more stand a little closer on a phone. From 800px on, every table has the same gap. */
const gap = (columns: number) => columns < 4 ? "gap-x-[clamp(0.5rem,2.5%,1.5rem)]" : "gap-x-[clamp(0.375rem,3%_-_4px,1.5rem)]";

const TableColumns = createContext<Column[]>([]);
const CellColumn = createContext(-1);

/**
 * On which sides a sideways scroller holds more than it shows. It also marks a
 * table that is clearly too wide even with its columns at their narrowest with
 * `data-scrolls`, which gives its text a readable width. Only the narrow columns
 * are ever compared with the room, so the wide ones cannot keep themselves.
 */
function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const measure = () => {
    const box = ref.current;
    if (!box) return;
    const start = box.scrollLeft > 1, end = box.scrollLeft + box.clientWidth < box.scrollWidth - 1;
    setEdges((seen) => (seen.start === start && seen.end === end ? seen : { start, end }));
  };
  // Before the first paint, then whenever the room, the rows or the font change.
  useLayoutEffect(() => {
    const box = ref.current, table = box?.querySelector("table");
    if (!box || !table) return;
    const fit = () => {
      const at = box.scrollLeft;
      table.removeAttribute("data-scrolls");
      if (box.scrollWidth > box.clientWidth + NEARLY_FITS) table.setAttribute("data-scrolls", "");
      if (box.scrollLeft !== at) box.scrollLeft = at;
      measure();
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    // A streamed row can widen the table inside a scroller that stays as it is.
    observer.observe(table);
    // A font that comes late changes the words' width, and may leave every box as it was.
    document.fonts?.addEventListener("loadingdone", fit);
    return () => { observer.disconnect(); document.fonts?.removeEventListener("loadingdone", fit); };
  }, []);
  return { ref, edges, measure };
}

/**
 * A Markdown table as a card: a header row, subtle row lines, figures
 * right-aligned in tabular numerals, a copy-as-CSV control, and text that wraps
 * so the columns share the width. A table too wide even then scrolls inside the
 * card, and fades on the side that holds more.
 */
export function MarkdownTable({ node, className, children, ...props }: ComponentProps<"table"> & ExtraProps) {
  const { ref, edges, measure } = useScrollEdges();
  const { csv, columns, rowCount } = useMemo(() => {
    const { header, body, aligns } = node ? rowsOf(node) : { header: [], body: [], aligns: [] };
    return { csv: tableCsv([...header, ...body]), columns: columnsOf(header, body, aligns), rowCount: body.length };
  }, [node]);
  return (
    // `relative` makes the card the containing block of the copy control's
    // screen-reader status line. Without it that absolutely positioned line
    // resolves against the nearest positioned ancestor, often the page, and a
    // table far down a scrolling panel stretches the page past the viewport.
    <div className="not-prose relative my-4 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1">
        <span className="text-sm text-muted-foreground">{rowCount === 1 ? "1 row" : `${rowCount} rows`}</span>
        <CopyButton text={csv} label="Copy CSV" />
      </div>
      {/* A keyboard reaches a sideways-scrolling table only when it can take focus. */}
      <div
        ref={ref}
        onScroll={measure}
        tabIndex={0}
        role="region"
        aria-label="Table"
        className={cn(
          "overflow-x-auto",
          (edges.start || edges.end) && "[mask-image:linear-gradient(to_right,transparent,black_var(--fade-start),black_calc(100%-var(--fade-end)),transparent)]",
          edges.start ? "[--fade-start:2.5rem]" : "[--fade-start:0px]",
          edges.end ? "[--fade-end:2.5rem]" : "[--fade-end:0px]",
          focusRingInset,
        )}
      >
        <TableColumns.Provider value={columns}>
          <table
            {...props}
            role="table"
            data-markdown-table=""
            className={cn(GRID, gap(columns.length), "text-sm text-foreground", PROSE_TABLE, className)}
            style={{ ...props.style, "--fitting": gridTracks(columns), "--scrolling": gridTracks(columns, true) } as CSSProperties}
          >
            {children}
          </table>
        </TableColumns.Provider>
      </div>
    </div>
  );
}

export function MarkdownTableHead({ node: _node, className, ...props }: ComponentProps<"thead"> & ExtraProps) {
  return <thead {...props} role="rowgroup" className={cn("bg-muted/50", className)} />;
}

export function MarkdownTableBody({ node: _node, className, ...props }: ComponentProps<"tbody"> & ExtraProps) {
  return <tbody {...props} role="rowgroup" className={cn("[&>tr:last-child>td]:border-b-0", className)} />;
}

export function MarkdownTableRow({ node: _node, children, ...props }: ComponentProps<"tr"> & ExtraProps) {
  let column = 0;
  return (
    <tr {...props} role="row">
      {Children.map(children, (child) =>
        isValidElement(child)
          ? <CellColumn.Provider value={column++}>{child}</CellColumn.Provider>
          : child,
      )}
    </tr>
  );
}

const SIDE: Record<Align, string> = {
  left: "text-left [.tangle-prose_&]:text-left!",
  center: "text-center [.tangle-prose_&]:text-center!",
  right: "text-right [.tangle-prose_&]:text-right!",
};

/** In a table that scrolls anyway, narrow text gains nothing and makes its row tall. */
const READABLE = {
  short: "[[data-scrolls]_&]:whitespace-nowrap [.tangle-prose_[data-scrolls]_&]:whitespace-nowrap!",
  long: "[[data-scrolls]_&]:min-w-[20ch]",
};

/** How a cell wraps, and the side it stands on. In a consumer's own table it stays on one line. */
function useCell(): { figure?: boolean; side: string; wrap: string; readable?: string } {
  const columns = useContext(TableColumns);
  const column = columns[useContext(CellColumn)];
  if (!column) return { side: "text-left", wrap: "whitespace-nowrap" };
  const readable = column.figure ? undefined : READABLE[column.text > READABLE_TEXT ? "long" : "short"];
  return { figure: column.figure, side: SIDE[column.align], readable, wrap: column.breaks ? "[overflow-wrap:anywhere]" : "[.tangle-prose_&]:whitespace-normal!" };
}

export function MarkdownTableHeaderCell({ node: _node, className, ...props }: ComponentProps<"th"> & ExtraProps) {
  const { side, wrap } = useCell();
  return (
    <th
      {...props}
      role="columnheader"
      className={cn(
        "border-b border-border px-3 py-2 font-semibold text-foreground",
        PROSE_CELL,
        side,
        wrap,
        className,
      )}
    />
  );
}

/** A path that has to wrap does so after a slash, before it breaks a name. */
export function breakAfterSlashes(text: ReactNode): ReactNode {
  if (typeof text !== "string" || !text.includes("/")) return text;
  return text.split("/").map((part, i) => i ? <Fragment key={i}>/<wbr />{part}</Fragment> : part);
}

/** Keeps each number with its unit. A line may still break between two of them, as in "1 h 20 min". */
function cellText(text: ReactNode): ReactNode {
  if (typeof text !== "string") return text;
  return text.split(MEASURE).map((part, i) => i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : <Fragment key={i}>{breakAfterSlashes(part)}</Fragment>);
}

export function MarkdownTableCell({ node: _node, className, children, ...props }: ComponentProps<"td"> & ExtraProps) {
  const { figure, side, wrap, readable } = useCell();
  const several = typeof children === "string" && children.split(MEASURE).length > 3;
  return (
    <td
      {...props}
      role="cell"
      className={cn(
        "border-b border-border/60 px-3 py-2 align-top",
        PROSE_CELL,
        side,
        figure && "tabular-nums",
        figure && !several ? "whitespace-nowrap [.tangle-prose_&]:whitespace-nowrap!" : wrap,
        readable,
        className,
      )}
    >
      {Children.map(children, cellText)}
    </td>
  );
}
