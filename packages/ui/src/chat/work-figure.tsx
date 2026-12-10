import { useId, type ReactNode } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "../primitives/button";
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

/** A report's finding and selected evidence. Width responds to the containing workspace. */
export function WorkReportSpread({ introduction, evidence }: { introduction: ReactNode; evidence: ReactNode }) {
  return <div className="@container/work-report min-w-0"><div className="grid min-w-0 items-start gap-5 @3xl/work-report:grid-cols-[minmax(0,.92fr)_minmax(0,1.18fr)] @3xl/work-report:gap-[clamp(1.75rem,5cqw,6.25rem)]">
    <div className="grid h-full min-w-0 content-stretch">{introduction}</div>
    <div className="min-w-0">{evidence}</div>
  </div></div>;
}
