"use client";

import { CircleAlert } from "lucide-react";
import * as React from "react";
import type { ControlSize } from "../lib/control-presentation";
import { cn } from "../lib/utils";
import { helpPresentation } from "../presentation";
import { InfoTip } from "./info-tip";
import { Label } from "./label";

export interface FieldProps {
  label: string;
  /** The control's id; the label targets it. */
  htmlFor: string;
  /**
   * The control size for everything in the field. Input, SelectTrigger, SegmentedControl and Slider inside take it
   * unless they set their own, so a form at one size shares one height and one text size.
   */
  size?: ControlSize;
  /** The current value read out at the end of the label row, such as a slider's number. Same size as the label. */
  value?: React.ReactNode;
  /** Help that explains what the setting does, shown from an info button. */
  info?: React.ReactNode;
  /** One short sentence the person needs to fill the field in. A `<b>` inside it reads as a figure. */
  hint?: React.ReactNode;
  /** A validation error. The control should set `aria-invalid` and reference {@link fieldMessageId}. */
  error?: React.ReactNode;
  /** A non-error status, such as a check that passed. */
  status?: React.ReactNode;
  /** Trailing content in the label row, such as a "Use default" action. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** The id of a field's hint, error, or status line, for the control's `aria-describedby`. */
export function fieldMessageId(htmlFor: string): string {
  return `${htmlFor}-message`;
}

/** The id of a field's label, for a control a `<label for>` cannot name (a slider thumb, a radio group). */
export function fieldLabelId(htmlFor: string): string {
  return `${htmlFor}-label`;
}

export interface FieldContextValue {
  size: ControlSize;
  labelId: string;
  messageId?: string;
}

const FieldContext = React.createContext<FieldContextValue | null>(null);

/** The enclosing Field's size and label, or null outside one. Controls read it to match their field. */
export function useFieldContext(): FieldContextValue | null {
  return React.useContext(FieldContext);
}

/**
 * A labelled form field: the label (with an optional info tip, a value readout and a trailing aside) above the
 * control, and one message line under it. The label and the readout are the label size, the message is the help size,
 * and the control takes the field's `size`, so every field in a form reads on one type scale and one control height.
 * An error replaces the status and the hint and is announced.
 */
export function Field({ label, htmlFor, size = "md", value, info, hint, error, status, aside, className, children }: FieldProps) {
  const message = error ?? status ?? hint;
  const labelId = fieldLabelId(htmlFor);
  const messageId = message ? fieldMessageId(htmlFor) : undefined;
  const context = React.useMemo(() => ({ size, labelId, messageId }), [size, labelId, messageId]);
  return (
    <FieldContext.Provider value={context}>
      <div className={cn("grid min-w-0 gap-2", className)} data-field-size={size}>
        <div className="flex min-h-5 items-baseline justify-between gap-3">
          <span className="flex min-w-0 items-center gap-1.5">
            <Label id={labelId} htmlFor={htmlFor} className="leading-5 text-foreground">{label}</Label>
            {info && <InfoTip label={label}>{info}</InfoTip>}
          </span>
          {value !== undefined && (
            <output
              htmlFor={htmlFor}
              aria-live="polite"
              className="shrink-0 text-[length:var(--font-size-label,0.875rem)] font-semibold leading-5 tabular-nums text-foreground"
            >
              {value}
            </output>
          )}
          {aside}
        </div>
        {children}
        {message && (
          <div
            id={messageId}
            role={error ? "alert" : undefined}
            className={cn(
              helpPresentation.root,
              "leading-5 [overflow-wrap:anywhere] [&_b]:font-semibold [&_b]:tabular-nums [&_b]:text-foreground [&_strong]:font-semibold [&_strong]:text-foreground",
              error ? "flex items-start gap-1.5 font-medium text-[var(--surface-danger-text)]" : "text-muted-foreground",
            )}
          >
            {error && <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
            {error ? <span className="min-w-0">{message}</span> : message}
          </div>
        )}
      </div>
    </FieldContext.Provider>
  );
}
