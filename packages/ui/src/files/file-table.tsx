export interface FileTableProps {
  /** The source filename, worksheet or data set. */
  label: string;
  columns: readonly string[];
  /** A bounded selection of saved values, in column order. */
  rows: readonly (readonly string[])[];
}

/**
 * A sticky header when columns fit, one label beside each value in a narrow
 * inspector. Keep a single accessible table and one copy of every value.
 */
export function FileTable({ label, columns, rows }: FileTableProps) {
  const headings = columns.map((text, i) => text.trim() ? text : `Column ${i + 1}`);
  return (
    <div className="@container/file-table min-h-0 min-w-0 overflow-auto rounded-[var(--radius-md)] border border-border bg-card">
      <table aria-label={label} role="table" className="w-full text-sm text-foreground tabular-nums @max-[34rem]/file-table:block">
        <thead role="rowgroup" className={rows.length ? "@max-[34rem]/file-table:sr-only" : undefined}>
          <tr role="row">
            {headings.map((name, i) => (
              <th key={i} role="columnheader" scope="col"
                className="sticky top-0 border-b border-border bg-card px-3 py-2 text-left align-top font-semibold whitespace-pre-wrap [overflow-wrap:anywhere]">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="divide-y divide-border @max-[34rem]/file-table:block">
          {rows.map((row, i) => (
            <tr key={i} role="row" className="hover:bg-accent @max-[34rem]/file-table:grid @max-[34rem]/file-table:gap-2 @max-[34rem]/file-table:p-3">
              {headings.map((name, j) => (
                <td key={j} role="cell"
                  className="min-w-24 px-3 py-2 align-top whitespace-pre-wrap [overflow-wrap:anywhere] @max-[34rem]/file-table:grid @max-[34rem]/file-table:min-w-0 @max-[34rem]/file-table:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @max-[34rem]/file-table:gap-3 @max-[34rem]/file-table:p-0">
                  <span aria-hidden="true" className="hidden font-medium text-muted-foreground @max-[34rem]/file-table:block">{name}</span>
                  <span>{row[j] ?? ""}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
