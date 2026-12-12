import { useId, type ReactNode } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "../primitives/button";
import { PageHeader } from "../primitives/page-header";
import { Skeleton } from "../primitives/skeleton";
import { cn } from "../lib/utils";

export interface WorkFigureProps {
  children: ReactNode;
  title: string;
  detail?: ReactNode;
  actions?: ReactNode;
  onInspect?: () => void;
  className?: string;
}

/** An image, plot or other visual artifact with its own caption and inspection target. */
export function WorkFigure({ children, title, detail, actions, onInspect, className }: WorkFigureProps) {
  const caption = useId();
  return <figure aria-labelledby={caption} className={cn("m-0 min-w-0", className)}>
    <div className="relative isolate overflow-hidden bg-muted">
      {children}
      {onInspect && <Button type="button" variant="bare" aria-label={`Inspect ${title}`}
        className="group absolute inset-0 h-full w-full rounded-none" onClick={onInspect}>
        <span aria-hidden className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full border border-border bg-card text-card-foreground shadow-sm group-hover:bg-accent"><Maximize2 className="size-4" /></span>
      </Button>}
    </div>
    <figcaption className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-border py-3">
      <div className="min-w-0"><strong id={caption} className="block text-sm font-semibold [overflow-wrap:anywhere]">{title}</strong>
        {detail && <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{detail}</div>}
      </div>{actions}
    </figcaption>
  </figure>;
}

export interface WorkReportSpreadProps {
  introduction: ReactNode;
  evidence?: ReactNode;
  /** Context about the originating work, separate from the displayed result. */
  footer?: ReactNode;
  /** Set the lead result apart from the surrounding collection. */
  variant?: "plain" | "feature";
}

/** Pair the finding with its evidence at the width of the workspace, including inside a split pane. */
export function WorkReportSpread({ introduction, evidence, footer, variant = "plain" }: WorkReportSpreadProps) {
  const feature = variant === "feature";
  return <div className="@container/work-report min-w-0">
    <div className={cn(
      "grid min-w-0 grid-cols-1 gap-5",
      feature ? "items-center rounded-xl border border-border bg-card p-4 text-card-foreground @md/work-report:p-6 @3xl/work-report:p-8" : "items-start",
      evidence && (feature
        ? "@3xl/work-report:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @3xl/work-report:gap-x-[clamp(1.5rem,4cqw,4rem)]"
        : "@3xl/work-report:grid-cols-[minmax(0,.92fr)_minmax(0,1.18fr)] @3xl/work-report:gap-x-[clamp(1.75rem,5cqw,6.25rem)]"),
    )}>
      <div className={cn("min-w-0", !feature && "grid h-full content-stretch")}>{introduction}</div>
      {evidence && <div className="min-w-0">{evidence}</div>}
      {footer && <div className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground [overflow-wrap:anywhere]">{footer}</div>}
    </div>
  </div>;
}

/** Shares the loaded feature's breakpoints, gutters and reading order. */
export function WorkReportSkeleton({ label, evidence = true, footer = true }: {
  label: string;
  evidence?: boolean;
  footer?: boolean;
}) {
  return <div role="status" aria-label={label}>
    <div aria-hidden="true">
      <WorkReportSpread variant="feature"
        introduction={<PageHeader presentation="feature" level={2}
          eyebrow={<Skeleton className="my-0.5 h-4 w-36 max-w-full"/>}
          title={<><Skeleton as="span" className="my-[.15em] h-[.85em] w-4/5"/><Skeleton as="span" className="h-[.85em] w-3/5"/></>}
          description={<><Skeleton as="span" className="my-2 h-4 w-full"/><Skeleton as="span" className="my-2 h-4 w-5/6"/><Skeleton as="span" className="h-4 w-2/5"/></>}
          actions={<><Skeleton className="h-10 w-32"/><Skeleton className="h-5 w-20"/></>}
        />}
        evidence={evidence && <Skeleton className="h-52 w-full @md/work-report:h-64"/>}
        footer={footer && <><Skeleton className="h-5 w-2/3"/><Skeleton className="h-9 w-20"/></>}
      />
    </div>
  </div>;
}
