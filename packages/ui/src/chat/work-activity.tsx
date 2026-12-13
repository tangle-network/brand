import type { ReactNode } from "react";
import { Progress } from "../primitives/progress";
import { Skeleton } from "../primitives/skeleton";

/** Nearby jobs in a workspace, before the report or the full collection. */
export function WorkActivityList({ label, children }: { label: string; children: ReactNode }) {
  return <div className="@container/work-activity min-w-0">
    <ul aria-label={label} className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))] gap-px overflow-hidden rounded-xl border border-border bg-border p-0">
      {children}
    </ul>
  </div>;
}

export interface WorkActivityProps {
  /** Use a heading with a real link when the work has a destination. */
  title: ReactNode;
  state: ReactNode;
  actions: ReactNode;
  /** Context such as project or next attempt. Stays visible alongside a measurement. */
  detail?: ReactNode;
  pending?: boolean;
  /** A measured quantity with its unit, never a guess at the chance of success. */
  reading?: { label: string; text: string; value: number; max: number };
}

/** Keep the title and actions usable as a recent reading arrives. */
export function WorkActivity({ title, state, actions, detail, pending, reading }: WorkActivityProps) {
  return <li className="@container/work-item min-w-0 bg-card text-card-foreground [overflow-wrap:anywhere]">
    <div className="flex h-full min-w-0 flex-col gap-3 p-4 @lg/work-item:p-5 @3xl/work-item:flex-row @3xl/work-item:items-center @3xl/work-item:gap-6 @3xl/work-item:p-6">
      <div className="flex min-w-0 grow flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-5 text-muted-foreground">
          <div className="flex min-w-0 items-center gap-2">{state}</div>
          {detail && <div className="min-w-0">{detail}</div>}
        </div>
        <div className="min-w-0 text-lg font-semibold leading-snug tracking-tight @lg/work-item:text-xl">{title}</div>
      </div>
      {(pending || reading) && <div className="grid min-w-0 gap-2 text-sm leading-5 tabular-nums text-muted-foreground @3xl/work-item:w-48 @3xl/work-item:shrink-0">
        {pending ? <>
          <Skeleton className="h-5 w-32 max-w-full"/>
          <Skeleton className="h-1 w-full"/>
        </> : reading && <>
          <span>{reading.text}</span>
          <Progress aria-label={reading.label} aria-valuetext={reading.text}
            max={reading.max} value={reading.value} className="h-1"/>
        </>}
      </div>}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 @3xl/work-item:shrink-0">{actions}</div>
    </div>
  </li>;
}
