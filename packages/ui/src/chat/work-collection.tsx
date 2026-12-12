import type { ReactNode } from 'react'
import { Button } from '../primitives/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../primitives/select'
import { Skeleton } from '../primitives/skeleton'

export interface WorkFilterOption { value: string; label: string; count?: number }

export interface WorkFilterProps {
  label: string
  value: string
  options: WorkFilterOption[]
  onChange: (value: string) => void
}

/** Show all short choices together, with a single chooser for smaller spaces and long lists. */
export function WorkFilter({ label, options, value, onChange }: WorkFilterProps) {
  const selected = options.find(item => item.value === value)
  const compact = options.length > 6 || options.reduce((sum, item) => sum + item.label.length, 0) > 74
  const count = (n?: number) => n == null ? null : <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{n}</span>
  return <div className="@container/work-filter min-w-0">
    {!compact && <div role="group" aria-label={label} className="hidden flex-wrap items-center gap-1.5 @3xl/work-filter:flex">
      {options.map(item => <Button key={item.value} variant={item.value === value ? 'outline' : 'ghost'}
        aria-pressed={item.value === value}
        className="min-w-0 max-w-full gap-2 aria-pressed:bg-card"
        onClick={() => onChange(item.value)}>
        <span className="truncate">{item.label}</span>{count(item.count)}
      </Button>)}
    </div>}
    <div className={compact ? 'max-w-sm' : 'max-w-sm @3xl/work-filter:hidden'}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} size="touch" className="bg-card">
          <SelectValue asChild><span className="flex min-w-0 flex-1 items-center justify-between gap-2">
            <span className="truncate font-medium">{selected?.label}</span>
            {selected && count(selected.count)}
          </span></SelectValue>
        </SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-2rem)]">
          {options.map(item => <SelectItem key={item.value} value={item.value} textValue={item.label}>
            <span className="flex min-w-0 items-center justify-between gap-3 leading-snug">
              <span className="whitespace-normal [overflow-wrap:anywhere]">{item.label}</span>{count(item.count)}
            </span>
          </SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  </div>
}

export function WorkCollection({ label, children }: { label: string; children: ReactNode }) {
  return <ul aria-label={label} className="@container/work-list m-0 min-w-0 list-none divide-y divide-border rounded-xl border border-border bg-card p-0 text-card-foreground">{children}</ul>
}

export interface WorkEntryProps {
  title: ReactNode
  meta?: ReactNode
  description?: ReactNode
  actions: ReactNode
}

/** Keep the main link, context and secondary controls separate at every width. */
export function WorkEntry({ title, meta, description, actions }: WorkEntryProps) {
  return <li className="relative flex min-w-0 flex-col gap-2.5 p-4 [overflow-wrap:anywhere] first:rounded-t-xl last:rounded-b-xl @2xl/work-list:flex-row @2xl/work-list:items-center @2xl/work-list:gap-6 @2xl/work-list:px-6 @2xl/work-list:py-5 motion-safe:transition-colors [@media(hover:hover)]:hover:bg-accent/30">
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      {meta && <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-5 text-muted-foreground">{meta}</div>}
      <div className="text-lg font-semibold leading-snug tracking-tight @3xl/work-list:text-xl">{title}</div>
      {description && <div className="max-w-prose text-base leading-relaxed text-muted-foreground">{description}</div>}
    </div>
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 @2xl/work-list:justify-end">{actions}</div>
  </li>
}

export function WorkCollectionSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return <div role="status" aria-label={label}>
    <div aria-hidden="true">
      <WorkCollection label={label}>{Array.from({ length: rows }, (_, i) =>
        <WorkEntry key={i} meta={<Skeleton className="h-4 w-28"/>}
          title={<Skeleton className="h-6 w-3/4 max-w-md"/>}
          description={<Skeleton className="h-4 w-1/2 max-w-sm"/>}
          actions={<Skeleton className="h-9 w-32"/>}/>)}</WorkCollection>
    </div>
  </div>
}
