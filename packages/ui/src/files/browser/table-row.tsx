/** All of one row of a table, under it. */
export const RowDetail = ({ label, names, cells }: { label: string; names: readonly string[]; cells: readonly (string | undefined)[] }) =>
  <dl aria-label={label} className="grid max-h-[45%] shrink-0 grid-cols-[minmax(6rem,max-content)_minmax(0,1fr)] gap-x-6 gap-y-1.5 overflow-auto border-t border-border px-4 py-3">
    {names.map((name, at) => cells[at] ? <div key={at} className="contents"><dt className="max-w-[24ch] truncate text-muted-foreground">{name}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{cells[at]}</dd></div> : null)}
  </dl>;
