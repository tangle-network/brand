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
  detail?: ReactNode;
  pending?: boolean;
  /** A measured quantity with its unit, never a guess at the chance of success. */
  reading?: { label: string; text: string; value: number; max: number };
}

/** Keep the title and actions usable as a recent reading arrives. */
export function WorkActivity({ title, state, actions, detail, pending, reading }: WorkActivityProps) {
  return <li className="flex min-w-0 flex-col gap-2.5 bg-card px-4 pb-2 pt-4 text-card-foreground [overflow-wrap:anywhere] @lg/work-activity:px-5 @3xl/work-activity:px-6">
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm leading-5 text-muted-foreground">
      <div className="flex min-w-0 items-center gap-2">{state}</div>
      {pending ? <Skeleton as="span" className="h-4 w-32 max-w-full"/> :
        reading ? <span className="tabular-nums">{reading.text}</span> : detail}
    </div>
    <div className="min-w-0 grow text-lg font-semibold leading-snug tracking-tight @3xl/work-activity:text-xl">{title}</div>
    {pending ? <Skeleton className="h-1 w-full"/> :
      reading && <Progress aria-label={reading.label} aria-valuetext={reading.text}
        max={reading.max} value={reading.value} className="h-1"/>}
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">{actions}</div>
  </li>;
}
