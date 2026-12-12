import { useId, type ReactNode } from "react";
import { ArrowDownToLine, ChevronRight } from "lucide-react";
import { Button } from "../primitives/button";
import { Skeleton } from "../primitives/skeleton";
import { cn } from "../lib/utils";

export interface WorkHandoffProps {
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  icon: ReactNode;
  action?: ReactNode;
  onOpen?: () => void;
  /** Use a native file link in place of onOpen. The label names the download in the host's language. */
  download?: { href: string; filename: string; label: string };
  className?: string;
}

/** One retained worker or artifact. Its open target and any secondary action are siblings. */
export function WorkHandoff({ title, description, meta, icon, action, onOpen, download, className }: WorkHandoffProps) {
  const titleId = useId();
  const metaId = useId();
  const indicator = "pointer-events-none relative size-4 shrink-0 self-center text-muted-foreground";
  const interactive = onOpen || download;
  return (
    <div className={cn(
      "relative isolate flex min-w-0 items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-card-foreground",
      interactive && "has-[:focus-visible]:border-ring motion-safe:transition-colors [@media(hover:hover)]:hover:bg-accent/40",
      className,
    )}>
      {download ? <a href={download.href} download={download.filename} aria-label={download.label}
        aria-describedby={meta ? metaId : undefined}
        className={cn("absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background")} />
        : onOpen && <Button type="button" variant="bare" aria-labelledby={titleId} onClick={onOpen}
        className="absolute inset-0 z-0 h-full w-full rounded-[inherit]" />}
      <span aria-hidden="true" className="pointer-events-none relative grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-accent/40 text-[var(--accent-text)]">{icon}</span>
      <div className={cn("relative min-w-0 flex-1 self-center [overflow-wrap:anywhere]",
        interactive && "pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto")}>
        <div id={titleId} className="text-sm font-semibold leading-5">{title}</div>
        {description && <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</div>}
        {meta && <div id={metaId} className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs leading-5 text-muted-foreground">{meta}</div>}
      </div>
      {action && <div className="relative shrink-0 self-center">{action}</div>}
      {download ? <ArrowDownToLine aria-hidden="true" className={indicator}/>
        : onOpen && <ChevronRight aria-hidden="true" className={indicator}/>}
    </div>
  );
}

/** Placeholder for a known handoff being fetched. Its label names the pending read. */
export function WorkHandoffSkeleton({ label }: { label: string }) {
  return <div role="status" aria-label={label} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
    <Skeleton aria-hidden="true" className="size-9 shrink-0 rounded-lg" />
    <div aria-hidden="true" className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-3 w-2/5 max-w-48" /><Skeleton className="h-3 w-3/4 max-w-96" />
    </div>
  </div>;
}
