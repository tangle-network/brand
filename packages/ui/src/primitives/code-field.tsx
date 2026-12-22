"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { ixTrack } from "../lib/interaction";
import { cn } from "../lib/utils";

/** The 32 symbols a short code uses: no 0, 1, I or O, so a person never mistakes one for another. */
export const CODE_FIELD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface CodeFieldProps {
  /** The characters typed so far, normalized. Omit it to let the field keep its own value. */
  value?: string;
  onChange?: (value: string) => void;
  /** Called once each time the last cell fills, with the whole code. */
  onComplete?: (code: string) => void;
  /** Cells in all (default 8). */
  length?: number;
  /** Cells per group; a hyphen sits between groups (default 4). */
  groupSize?: number;
  /** Accepted symbols after uppercasing; everything else is dropped (default `CODE_FIELD_ALPHABET`). */
  alphabet?: string;
  /** Dims the cells and shows a spinner, as while a lookup runs. */
  busy?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** The input's accessible name; the field has no visible label of its own. */
  "aria-label": string;
  "aria-describedby"?: string;
  id?: string;
  className?: string;
}

/** Uppercases and keeps only the alphabet's symbols, so "wdjb mjht", "WDJB-MJHT" and "wdjbmjht" all read WDJBMJHT. */
export function normalizeCode(raw: string, alphabet = CODE_FIELD_ALPHABET, length = 8): string {
  let out = "";
  for (const ch of raw.toUpperCase()) {
    if (alphabet.includes(ch)) out += ch;
    if (out.length === length) break;
  }
  return out;
}

/**
 * A short code typed or pasted into one real input, drawn as cells in groups.
 * The cells are decoration (aria-hidden); the input carries one-time-code
 * autocomplete, so a phone can offer the code and assistive technology reads
 * one field. 8 cells of 34px with 4px gaps and 12px between the two groups
 * make 308px, which fits a 360px phone with 16px gutters.
 */
export const CodeField = React.forwardRef<HTMLInputElement, CodeFieldProps>(function CodeField(
  {
    value: controlled, onChange, onComplete, length = 8, groupSize = 4, alphabet = CODE_FIELD_ALPHABET,
    busy = false, invalid = false, disabled = false, autoFocus, id, className,
    "aria-label": ariaLabel, "aria-describedby": describedBy,
  },
  ref,
) {
  const [own, setOwn] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const value = normalizeCode(controlled ?? own, alphabet, length);
  const groups = Math.ceil(length / groupSize);

  function change(raw: string) {
    const next = normalizeCode(raw, alphabet, length);
    if (controlled === undefined) setOwn(next);
    onChange?.(next);
    if (next.length === length && next !== value) onComplete?.(next);
  }

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < length; i += 1) {
    if (i > 0 && i % groupSize === 0) {
      cells.push(
        <span key={`gap-${i}`} className="flex w-3 items-center justify-center text-muted-foreground" aria-hidden>
          –
        </span>,
      );
    }
    const active = focused && !busy && (i === value.length || (value.length === length && i === length - 1));
    cells.push(
      <span
        key={i}
        data-code-cell=""
        data-filled={i < value.length ? "" : undefined}
        className={cn(
          "flex h-11 w-[34px] items-center justify-center rounded-md border font-mono text-2xl font-semibold uppercase",
          ixTrack,
          i % groupSize !== groupSize - 1 && i !== length - 1 && "mr-1",
          invalid ? "border-destructive" : active ? "border-ring ring-2 ring-ring/40" : "border-input",
        )}
      >
        {value[i] ?? ""}
      </span>,
    );
  }

  return (
    <div
      data-code-field=""
      data-busy={busy ? "" : undefined}
      className={cn("relative inline-flex", disabled && "opacity-50", className)}
      style={{ minWidth: length * 34 + (length - groups) * 4 + (groups - 1) * 12 }}
    >
      <div className={cn("flex", busy && "opacity-50")} aria-hidden>{cells}</div>
      {busy && (
        <Loader2 className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />
      )}
      <input
        ref={ref}
        id={id}
        value={value}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        readOnly={busy}
        autoFocus={autoFocus}
        autoComplete="one-time-code"
        autoCapitalize="characters"
        autoCorrect="off"
        inputMode="text"
        spellCheck={false}
        maxLength={length + groups - 1}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-busy={busy || undefined}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
      />
    </div>
  );
});
