import { useId, type ReactNode } from "react";
import { ArrowDownToLine, ChevronRight } from "lucide-react";
import { Button } from "../primitives/button";
import { Sprite, spriteFor, type SpriteName } from "../primitives/sprite";
import { Skeleton } from "../primitives/skeleton";
import { cn } from "../lib/utils";

export interface WorkHandoffProps {
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  /** A supplied identity or product mark takes precedence over the work sprite. */
  icon?: ReactNode;
  sprite?: SpriteName;
  action?: ReactNode;
  onOpen?: () => void;
  /** Use a native file link in place of onOpen. The label names the download in the host's language. */
  download?: { href: string; filename: string; label: string };
  className?: string;
}

/** One retained worker or artifact. Its open target and any secondary action are siblings. */
export function WorkHandoff({ title, description, meta, icon, sprite, action, onOpen, download, className }: WorkHandoffProps) {
  const titleId = useId();
  const metaId = useId();
  const indicator = "pointer-events-none relative size-4 shrink-0 self-center text-muted-foreground";
  const interactive = onOpen || download;
  return (
    <div className={cn(
      "relative isolate flex min-w-0 items-center gap-3.5 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-[inset_0_1px_0_var(--border-subtle),0_4px_12px_-5px_hsl(var(--shadow-color)/.28),var(--shadow-raised)]",
      interactive && "has-[:focus-visible]:border-ring motion-safe:transition-colors [@media(hover:hover)]:hover:bg-accent/40",
      className,
    )}>
      {download ? <a href={download.href} download={download.filename} aria-label={download.label}
        aria-describedby={meta ? metaId : undefined}
        className={cn("absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background")} />
        : onOpen && <Button type="button" variant="bare" aria-labelledby={titleId} onClick={onOpen}
        className="absolute inset-0 z-0 h-full w-full rounded-[inherit]" />}
      {icon != null ? <span aria-hidden="true" className="pointer-events-none relative grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-accent/40 text-[var(--accent-text)]">{icon}</span>
        : <Sprite name={sprite ?? spriteFor({ filename: download?.filename ?? title })} size={64} plate className="pointer-events-none" />}
      <div className={cn("relative flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 [overflow-wrap:anywhere]",
        interactive && "pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto")}>
        <div className="min-w-0 flex-[1_1_10rem]">
          <div id={titleId} className="text-lg font-semibold leading-snug tracking-tight">{title}</div>
          {description && <div className="mt-1 text-base leading-snug text-muted-foreground">{description}</div>}
          {meta && <div id={metaId} className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-5 text-muted-foreground">{meta}</div>}
        </div>
        {action && <div className="pointer-events-auto shrink-0">{action}</div>}
      </div>
      {download ? <ArrowDownToLine aria-hidden="true" className={indicator}/>
        : onOpen && <ChevronRight aria-hidden="true" className={indicator}/>}
    </div>
  );
}

/** Placeholder for a known handoff being fetched. Its label names the pending read. */
export function WorkHandoffSkeleton({ label }: { label: string }) {
  return <div role="status" aria-label={label} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
    <Skeleton aria-hidden="true" className="size-16 shrink-0 rounded-xl" />
    <div aria-hidden="true" className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-3 w-2/5 max-w-48" /><Skeleton className="h-3 w-3/4 max-w-96" />
    </div>
  </div>;
}
