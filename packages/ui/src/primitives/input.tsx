"use client";

import * as React from "react";
import { controlRadius, controlSizes, controlText, fieldPresentation, fieldTouchText } from "../lib/control-presentation";
import { focusFieldInvalid } from "../lib/focus";
import { cn } from "../lib/utils";
import { descriptionIds, useFieldContext } from "./field-context";
import { HelpText } from "./help-text";
import { Label } from "./label";

import { inputVariants } from "../presentation";
import { type VariantProps } from "class-variance-authority";

function labelText(size?: TextareaProps["size"]) {
  return cn("block leading-5", fieldTouchText, size === "sm" ? controlText.sm : size === "lg" || size === "touch" ? controlText.lg : controlText.md);
}

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
    VariantProps<typeof inputVariants> {
  label?: string;
  error?: string;
  hint?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className, type, variant, size: ownSize, label, error, hint, id,
      "aria-describedby": describedBy, "aria-invalid": invalid, ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const field = useFieldContext(id);
    const inputId = id ?? field?.id ?? generatedId;
    const size = ownSize ?? field?.size;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;

    const input = (
      <input
        type={type}
        id={inputId}
        className={cn(inputVariants({ variant: error ? "error" : variant, size, className }))}
        ref={ref}
        {...props}
        aria-describedby={descriptionIds(describedBy, field?.messageId, hintId, errorId)}
        aria-invalid={error || variant === "error" ? true : invalid ?? field?.invalid}
      />
    );

    if (!label && !error && !hint) return input;

    return (
      <div className="w-full space-y-1.5">
        {label && <Label htmlFor={inputId} className={labelText(size)}>{label}</Label>}
        {input}
        {error && <HelpText id={errorId} tone="error">{error}</HelpText>}
        {hint && <HelpText id={hintId}>{hint}</HelpText>}
      </div>
    );
  },
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Both values render the same field. */
  variant?: "default" | "sandbox";
  /** Text, padding and corner from the control scale; the 120px well is unchanged. compact and touch remain. */
  size?: "default" | "sm" | "md" | "lg" | "compact" | "touch";
  label?: string;
  error?: string;
  hint?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    // `variant` is taken out so it never reaches the DOM element.
    {
      className, variant: _variant, size: ownSize, label, error, hint, id,
      "aria-describedby": describedBy, "aria-invalid": invalid, ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const field = useFieldContext(id);
    const textareaId = id ?? field?.id ?? generatedId;
    const hintId = hint ? `${textareaId}-hint` : undefined;
    const errorId = error ? `${textareaId}-error` : undefined;

    const size = ownSize ?? field?.size ?? "default";
    const textarea = (
      <textarea
        id={textareaId}
        className={cn(
          "flex min-h-[120px] w-full resize-y border px-3 py-2",
          "placeholder:text-[var(--field-placeholder,var(--text-dim))]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          fieldPresentation,
          fieldTouchText,
          size === "sm" ? cn(controlText.sm, controlRadius.sm, "px-2.5") : size === "lg" ? cn(controlText.lg, controlRadius.lg, "px-4 py-3") : cn(controlText.md, controlRadius.md),
          error && focusFieldInvalid,
          size === "compact" && "min-h-24 px-3 py-2",
          size === "touch" && "text-base",
          className,
        )}
        ref={ref}
        {...props}
        aria-describedby={descriptionIds(describedBy, field?.messageId, hintId, errorId)}
        aria-invalid={error ? true : invalid ?? field?.invalid}
      />
    );

    if (!label && !error && !hint) return textarea;

    return (
      <div className="w-full space-y-1.5">
        {label && <Label htmlFor={textareaId} className={labelText(size)}>{label}</Label>}
        {textarea}
        {error && <HelpText id={errorId} tone="error">{error}</HelpText>}
        {hint && <HelpText id={hintId}>{hint}</HelpText>}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

export { Input, Textarea };
