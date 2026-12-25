import { type ReactNode } from "react";
import { cn } from "../lib/utils";

export interface ArtifactPaneProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  headerActions?: ReactNode;
  tabs?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  emptyState?: ReactNode;
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Extra classes for the header band (e.g. to align its surface with the host chrome). */
  headerClassName?: string;
  /**
   * Suppress the eyebrow/title/subtitle/meta block. Use when the host already
   * shows the artifact's identity elsewhere (e.g. a surrounding path row), so the
   * pane keeps only its tabs, toolbar, and header actions. The whole header row
   * collapses when nothing else would render in it.
   */
  hideTitleBlock?: boolean;
}

/**
 * ArtifactPane — shared frame for files, previews, documents, inspectors, and
 * other artifact-like surfaces inside sandbox applications.
 */
export function ArtifactPane({
  eyebrow,
  title,
  subtitle,
  meta,
  headerActions,
  tabs,
  toolbar,
  footer,
  emptyState,
  children,
  className,
  contentClassName,
  headerClassName,
  hideTitleBlock = false,
}: ArtifactPaneProps) {
  const hasContent = children !== undefined && children !== null;
  const hasHeader = !hideTitleBlock || headerActions || tabs || toolbar;

  return (
    <section data-artifact-pane className={cn("flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--work-page,var(--chat-panel))] text-foreground", className)}>
      {hasHeader && (
        <header data-artifact-header className={cn(
          "flex min-h-12 shrink-0 items-center gap-2 overflow-x-auto bg-[var(--work-surface,var(--chat-field))] px-3 py-1 text-[length:calc(15px*var(--sheet-type,1))] [scrollbar-width:thin]",
          headerClassName,
        )}>
          {!hideTitleBlock && <>
            {eyebrow && <span className="shrink-0 text-muted-foreground">{eyebrow}</span>}
            <div className="flex min-w-0 shrink-0 items-center gap-2 font-semibold text-[length:var(--type-secondary,15px)]">{title}</div>
            {subtitle && <span title={typeof subtitle === "string" ? subtitle : undefined} className="min-w-[4ch] truncate font-mono text-[length:calc(15px*var(--sheet-type,1))] text-[var(--chat-muted)]">{subtitle}</span>}
            {meta && <span className="shrink-0 rounded-full bg-[var(--chat-chip)] px-2 py-1 text-[length:calc(15px*var(--sheet-type,1))]">{meta}</span>}
          </>}
          {tabs}
          {(toolbar || headerActions) && <div className="ml-auto flex shrink-0 items-center gap-1">
            {toolbar}{headerActions}
          </div>}
        </header>
      )}
      <div className={cn("min-h-0 min-w-0 flex-1 overflow-auto", contentClassName)}>
        {hasContent ? children : emptyState && <div className="flex h-full items-center justify-center p-4">{emptyState}</div>}
      </div>
      {footer && <footer className="shrink-0 bg-card px-3 py-2">{footer}</footer>}
    </section>
  );
}
