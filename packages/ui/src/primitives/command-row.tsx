import { useEffect, useRef, type HTMLAttributes } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "../lib/utils";
import { bindCommandRow, bindCopyButton, codeSurfacePresentation as surface } from "../lib/code-presentation";

export interface CopyChipProps {
  /** The exact text written to the clipboard. */
  text: string;
  /** Spoken name, naming what is copied ("Copy install command"). */
  label?: string;
  /** "word" (80px, reads Copy then Copied) on a command row or terminal; "icon" (32px) elsewhere. */
  size?: "word" | "icon";
  className?: string;
}

/** The face both Copy sizes draw; the stylesheet shows one side from data-copy-state, so the width never changes. */
function CopyFace({ size }: { size: "word" | "icon" }) {
  return size === "word" ? (
    <span className={surface.copyFace}><span data-copy-show="idle">Copy</span><span data-copy-show="done">Copied</span></span>
  ) : (
    <span className={surface.copyFace}><Copy aria-hidden="true" data-copy-show="idle" /><Check aria-hidden="true" data-copy-show="done" /></span>
  );
}

/** One Copy control on the shared clipboard helper. It sets data-copy-state idle, done or failed. */
export function CopyChip({ text, label = "Copy", size = "icon", className }: CopyChipProps) {
  const button = useRef<HTMLButtonElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const current = useRef(text);
  current.current = text;
  useEffect(() => (button.current && status.current ? bindCopyButton(button.current, status.current, () => current.current) : undefined), []);
  return (
    <>
      <button ref={button} type="button" aria-label={label} data-copy-size={size} className={cn(surface.copy, className)}>
        <CopyFace size={size} />
      </button>
      <span ref={status} role="status" aria-live="polite" className="sr-only" />
    </>
  );
}

export interface CommandRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The exact command copied. The "$" is drawn by the stylesheet and is never copied or selected. */
  command: string;
  /** Spoken name of the Copy chip. */
  copyLabel?: string;
}

/**
 * One line a reader pastes into a terminal: always ink, a lilac "$", the command wrapping under
 * its own first letter, and the 80px Copy chip. A click anywhere else on the row also copies,
 * unless text in it is selected.
 */
export function CommandRow({ command, copyLabel = "Copy command", className, ...props }: CommandRowProps) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => (row.current ? bindCommandRow(row.current) : undefined), []);
  return (
    <div {...props} ref={row} data-code-scheme="dark" className={cn(surface.commandRow, className)}>
      <span aria-hidden="true" className={surface.prompt} />
      <code className={surface.command}>{command}</code>
      <button type="button" aria-label={copyLabel} data-copy-size="word" className={surface.copy}>
        <CopyFace size="word" />
      </button>
      <span role="status" aria-live="polite" className="sr-only" />
    </div>
  );
}
