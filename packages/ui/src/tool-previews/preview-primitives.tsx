import { createContext, useContext, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../lib/utils";

/** True inside an opened run row, which already names the tool and draws the surface. */
export const InToolRow = createContext(false);

export interface PreviewCardProps {
  icon: ReactNode;
  title: string;
  description?: string;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function PreviewCard({
  icon,
  title,
  description,
  meta,
  children,
  className,
}: PreviewCardProps) {
  const embedded = useContext(InToolRow);
  return (
    <section className={cn("tangle-tool-detail space-y-2", className)}>
      {!embedded && <header className="flex min-w-0 items-center gap-2">
        <span className="text-[var(--accent-text)]">{icon}</span>
        <strong>{title}</strong>
        {description && <span className="min-w-0 truncate">{description}</span>}
      </header>}
      {meta}
      {children}
    </section>
  );
}

export function PreviewEmpty({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "py-2 text-muted-foreground",
        className,
      )}
    >
      {label}
    </div>
  );
}

export function PreviewError({ error }: { error: string }) {
  return (
    <div className="py-2 text-[var(--surface-danger-text)]">
      {error}
    </div>
  );
}

export function PreviewLoading({ label = "Running…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-2 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      <span>{label}</span>
    </div>
  );
}
