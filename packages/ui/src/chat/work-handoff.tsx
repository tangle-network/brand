import { useId, type MouseEvent, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { Button } from "../primitives/button";
import { Sprite, spriteFor, type SpriteName } from "../primitives/sprite";
import { Skeleton } from "../primitives/skeleton";
import { tokenMilliseconds } from "../utils/token-milliseconds";
import { cn } from "../lib/utils";

export interface WorkHandoffProps {
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  /** Optional host identity mark beside the status. */
  icon?: ReactNode;
  sprite?: SpriteName;
  action?: ReactNode;
  onOpen?: () => void;
  download?: { href: string; filename: string; label: string };
  className?: string;
}

function release(event: MouseEvent<HTMLElement>) {
  const button = (event.target as Element).closest<HTMLElement>("button,a");
  if (!button || !button.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const easing = getComputedStyle(button).getPropertyValue("--work-settle").trim();
  const face = button.querySelector("[data-work-face]") ?? button;
  const duration = tokenMilliseconds("--duration-settle", button) ?? 600;
  const peak = tokenMilliseconds("--duration-pop", button) ?? 180;
  if (!duration) return;
  face.animate([
    { scale: ".96", easing }, { scale: "1.06", offset: Math.min(1, peak / duration), easing }, { scale: "1" },
  ], { duration });
}

/** The visible primary control also covers the title. Secondary actions stay independent. */
export function WorkHandoff({ title, description, meta, icon, sprite, action, onOpen, download, className }: WorkHandoffProps) {
  const metaId = useId();
  return <div data-work-handoff data-ticket={download ? "" : undefined} onClickCapture={release}
    className={cn("relative isolate min-w-0", className)}>
    <div data-work-picture aria-hidden="true"><Sprite name={sprite ?? spriteFor({ filename: download?.filename ?? title })} size={download ? 40 : 96} className={download ? undefined : "max-sm:max-h-16 max-sm:max-w-16"} /></div>
    <div data-work-copy>
      <div data-work-title title={title}>{title}</div>
      {description && <div data-work-description title={typeof description === "string" ? description : undefined}>{description}</div>}
      {(meta || icon) && <div id={metaId} data-work-meta>{icon}{meta}</div>}
    </div>
    {(download || onOpen || action) && <div data-work-actions>
      {download ? <Button asChild variant="bare" className="work-open">
        <a href={download.href} download={download.filename} aria-label={download.label} aria-describedby={meta ? metaId : undefined}>
          <span data-work-face><ArrowDownToLine aria-hidden size={16} /><span>Download</span></span>
        </a>
      </Button> : onOpen && <Button variant="bare" type="button" className="work-open" aria-label={title} onClick={onOpen}>
        <span data-work-face>Open <ArrowUpRight aria-hidden size={16} /></span>
      </Button>}
      {action && <div data-work-secondary>{action}</div>}
    </div>}
  </div>;
}

export function WorkHandoffSkeleton({ label }: { label: string }) {
  return <div data-work-handoff role="status" aria-label={label}>
    <Skeleton aria-hidden className="size-10 rounded-xl" />
    <div aria-hidden className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-4 w-2/5 max-w-48" /><Skeleton className="h-3 w-3/4 max-w-96" />
    </div>
  </div>;
}
