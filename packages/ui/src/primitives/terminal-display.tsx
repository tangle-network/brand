import * as React from "react";
import { useEffect, useRef } from "react";
import { ChatComposer } from "../chat/composer";
import { cn } from "../lib/utils";

export interface TerminalDisplayProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "sandbox";
  title?: string;
  showHeader?: boolean;
  autoScroll?: boolean;
  maxHeight?: string;
}

const TerminalDisplay = React.forwardRef<HTMLDivElement, TerminalDisplayProps>(
  (
    {
      className,
      variant = "default",
      title = "Terminal",
      showHeader = true,
      autoScroll = true,
      maxHeight = "400px",
      children,
      ...props
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (autoScroll && containerRef.current) {
        containerRef.current.scrollTop = containerRef.current.scrollHeight;
      }
    }, [autoScroll]);

    const variants = {
      default: "border-border",
      sandbox: "border-border shadow-[var(--shadow-accent)]",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "overflow-hidden rounded-xl border bg-background font-mono text-sm",
          variants[variant],
          className,
        )}
        {...props}
      >
        {showHeader && (
          <div className="flex items-center border-b border-border bg-card px-4 py-3">
            <span className="text-muted-foreground text-xs">{title}</span>
          </div>
        )}
        <div
          ref={containerRef}
          className="overflow-auto p-4"
          style={{ maxHeight }}
        >
          {children}
        </div>
      </div>
    );
  },
);
TerminalDisplay.displayName = "TerminalDisplay";

export interface TerminalLineProps
  extends React.HTMLAttributes<HTMLDivElement> {
  type?:
    | "input"
    | "output"
    | "error"
    | "success"
    | "info"
    | "thinking"
    | "command"
    | "warning";
  prompt?: string;
  timestamp?: string;
}

const TerminalLine = React.forwardRef<HTMLDivElement, TerminalLineProps>(
  (
    { className, type = "output", prompt = "$", timestamp, children, ...props },
    ref,
  ) => {
    const typeStyles = {
      input:    "text-foreground",
      output:   "text-foreground",
      error:    "text-[var(--surface-danger-text)]",
      success:  "text-[var(--surface-success-text)]",
      info:     "text-[var(--surface-info-text)]",
      thinking: "text-[var(--surface-warning-text)] animate-pulse",
      command:  "text-foreground",
      warning:  "text-[var(--surface-warning-text)]",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "flex items-start gap-2 py-0.5 leading-relaxed",
          typeStyles[type],
          className,
        )}
        {...props}
      >
        {(type === "input" || type === "command") && (
          <span className="shrink-0 select-none text-[var(--surface-success-text)]">{prompt}</span>
        )}
        {type === "thinking" && (
          <span className="shrink-0 select-none">...</span>
        )}
        {timestamp && (
          <span className="shrink-0 select-none text-[var(--text-dim)]">
            [{timestamp}]
          </span>
        )}
        <span className="whitespace-pre-wrap break-all">{children}</span>
      </div>
    );
  },
);
TerminalLine.displayName = "TerminalLine";

const TerminalCursor = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      "ml-0.5 inline-block h-4 w-2 animate-pulse bg-foreground",
      className,
    )}
    {...props}
  />
));
TerminalCursor.displayName = "TerminalCursor";

export interface TerminalInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onSubmit"> {
  onSubmit?: (value: string) => void;
  /** Both values render the same field. */
  variant?: "default" | "sandbox";
}

const TerminalInput = React.forwardRef<HTMLInputElement, TerminalInputProps>(
  ({ className, onSubmit, variant: _variant, value, defaultValue, onChange, onKeyDown, disabled, ...props }, ref) => {
    const [draft, setDraft] = React.useState(String(defaultValue ?? ""));
    const command = String(value ?? draft);
    const run = () => {
      if (!disabled && onSubmit && command.trim()) {
        onSubmit(command.trim());
        setDraft("");
      }
    };
    return <ChatComposer variant="command" value={command} onValueChange={setDraft} onSend={run}
      disabled={disabled} canSend={Boolean(command.trim() && onSubmit)} rootProps={{ className }}
      editor={<input type="text" {...props} ref={ref} aria-label={props["aria-label"] ?? "Command"}
        disabled={disabled} value={command} onChange={event => {
          setDraft(event.currentTarget.value);
          onChange?.(event);
        }} onKeyDown={event => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "Enter" || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
          event.preventDefault();
          if (!event.repeat) run();
        }} />} />;
  },
);
TerminalInput.displayName = "TerminalInput";

export { TerminalDisplay, TerminalLine, TerminalCursor, TerminalInput };
