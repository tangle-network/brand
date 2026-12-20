"use client";

import { CircleAlert } from "lucide-react";
import * as React from "react";
import { type ControlSize, controlText, fieldTouchText } from "../lib/control-presentation";
import { cn } from "../lib/utils";
import { helpPresentation } from "../presentation";
import { FieldContext } from "./field-context";
import { InfoTip } from "./info-tip";
import { Label } from "./label";

export interface FieldProps {
  label: string;
  /** The control's id. Shared controls inherit it unless they supply their own. */
  htmlFor: string;
  /** Size of the control, its label and value. Defaults to md. */
  size?: ControlSize;
  /** A value beside the label, such as the current number on a slider. */
  value?: React.ReactNode;
  /** Extra help behind the info button. */
  info?: React.ReactNode;
  hint?: React.ReactNode;
  /** Replaces status and hint and marks the control invalid. */
  error?: React.ReactNode;
  status?: React.ReactNode;
  /** A trailing action, such as "Use default". */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** The id of a field's hint, error, or status line, for the control's `aria-describedby`. */
export function fieldMessageId(htmlFor: string): string {
  return `${htmlFor}-message`;
}

/** One label, one control and one message. Only the control inherits the field's wiring. */
export function Field({ label, htmlFor, size = "md", value, info, hint, error, status, aside, className, children }: FieldProps) {
  const message = error ?? status ?? hint;
  const labelId = `${htmlFor}-label`;
  const messageId = message != null && message !== false && message !== "" ? fieldMessageId(htmlFor) : undefined;
  const invalid = Boolean(error) || undefined;
  const context = React.useMemo(
    () => ({ id: htmlFor, size, labelId, messageId, invalid }),
    [htmlFor, size, labelId, messageId, invalid],
  );
  const text = cn(controlText[size], fieldTouchText, "leading-5");
  return (
    <div className={cn("grid min-w-0 grid-cols-1 gap-1.5", className)} data-field-size={size}>
      <div className="flex min-h-5 items-center gap-3">
        <span className="me-auto flex min-w-0 items-center gap-1.5">
          <Label id={labelId} htmlFor={htmlFor} className={cn(text, "text-foreground wrap-anywhere")}>{label}</Label>
          {info && <InfoTip label={label}>{info}</InfoTip>}
        </span>
        {value != null && (
          <output htmlFor={htmlFor} aria-live="off" className={cn(text, "font-semibold tabular-nums text-[var(--accent-text)]")}>
            {value}
          </output>
        )}
        {aside}
      </div>
      <FieldContext.Provider value={context}>{children}</FieldContext.Provider>
      {messageId && (
        <div
          id={messageId}
          role={invalid ? "alert" : undefined}
          className={cn(
            helpPresentation.root,
            "wrap-anywhere [&_b]:font-semibold [&_b]:tabular-nums [&_b]:text-foreground [&_strong]:font-semibold [&_strong]:text-foreground",
            invalid ? ["flex items-start gap-1.5", helpPresentation.error] : helpPresentation.hint,
          )}
        >
          {invalid && <CircleAlert aria-hidden="true" className="size-4 shrink-0" />}
          {invalid ? <span className="min-w-0">{message}</span> : message}
        </div>
      )}
    </div>
  );
}
