import { cn } from "../lib/utils";

function Skeleton({
  as: Tag = "div",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { as?: "div" | "span" }) {
  return (
    <Tag
      className={cn("block animate-pulse motion-reduce:animate-none rounded-lg bg-foreground/10", className)}
      {...props}
    />
  );
}

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "space-y-4 rounded-xl border border-border bg-card p-6",
        className,
      )}
    >
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="space-y-2 pt-4">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-4/6" />
      </div>
    </div>
  );
}

function SkeletonTable({ rows = 5, layout = "columns", label }: {
  rows?: number;
  /** A primary record and secondary metadata, or a grid of comparable values. */
  layout?: "columns" | "records";
  label?: string;
}) {
  const status = label ? { role: "status", "aria-label": label } : {};
  if (layout === "records") {
    return (
      <div {...status} className="@container divide-y divide-border rounded-xl border border-border bg-card px-5">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} aria-hidden="true" className="flex items-center gap-5 py-5">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className={i % 2 ? "h-4 w-2/3 max-w-80" : "h-4 w-4/5 max-w-96"} />
              <Skeleton className="h-3 w-1/3 max-w-36" />
            </div>
            <Skeleton className="hidden h-4 w-16 @min-[32rem]:block" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div {...status} className="space-y-3">
      <div className="flex gap-4 border-border border-b pb-2">
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-4 w-1/4" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/4" />
        </div>
      ))}
    </div>
  );
}

export { Skeleton, SkeletonCard, SkeletonTable };
