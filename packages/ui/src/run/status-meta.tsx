import {
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleQuestionMark,
  CircleStop,
  CircleX,
  Hourglass,
  type LucideIcon,
  type LucideProps,
  RedoDot,
} from "lucide-react";
import { cn } from "../lib/utils";
import { NeedsYou } from "../primitives/needs-you";

/** The states an agent or a run reports. Every surface names them with `statusMeta`. */
export type RunStatus =
  | "running" | "waiting" | "needs-you" | "done" | "failed" | "stopped" | "idle" | "unknown"
  /** A step still to come, whether its run goes on or has failed. `waiting` is for work held up by a time or an event. */
  | "not-started"
  /** A step the run passed over on purpose. */
  | "skipped";

export interface StatusMeta {
  /** The one word for the state. A qualifier such as "Shipped" follows Done; it never replaces it. */
  label: string;
  /** The glyph, drawn on the 16px grid at stroke 1.75 (`RunStatusIcon` does both). */
  icon: LucideIcon;
  /** The Brand colour token for the glyph and any bare status text: `color: var(<token>)`. */
  token: `--${string}`;
}

// Violet is at work, green and red are outcomes, ink waits for a person, and dim text needs nothing. `.tangle-data-status` in presentation.css takes the same inks.
const META: Record<RunStatus, StatusMeta> = {
  running: { label: "Running", icon: CircleDot, token: "--surface-info-text" },
  waiting: { label: "Waiting", icon: Hourglass, token: "--surface-neutral-text" },
  "needs-you": { label: "Needs you", icon: NeedsYou, token: "--text-primary" },
  done: { label: "Done", icon: CircleCheck, token: "--run-pass" },
  failed: { label: "Failed", icon: CircleX, token: "--run-fail" },
  stopped: { label: "Stopped", icon: CircleStop, token: "--text-dim" },
  "not-started": { label: "Not started", icon: CircleDashed, token: "--text-dim" },
  skipped: { label: "Skipped", icon: RedoDot, token: "--text-dim" },
  idle: { label: "Idle", icon: CircleDashed, token: "--surface-neutral-text" },
  unknown: { label: "Unknown", icon: CircleQuestionMark, token: "--surface-neutral-text" },
};

// The vocabularies ui and its products already speak, so each maps here once.
const ALIASES: Record<string, RunStatus> = {
  active: "running", live: "running", working: "running", in_progress: "running", "in-progress": "running", streaming: "running",
  starting: "waiting", stalled: "waiting", pending: "waiting", queued: "waiting", blocked: "waiting",
  "attention-needed": "needs-you", needs_you: "needs-you", needs_input: "needs-you", awaiting_input: "needs-you",
  winner: "done", passed: "done", pass: "done", solved: "done", completed: "done", complete: "done", success: "done", succeeded: "done", shipped: "done",
  error: "failed", errored: "failed", fail: "failed", "driver-failed": "failed", down: "failed",
  not_started: "not-started", unstarted: "not-started", "not-run": "not-started", not_run: "not-started",
  "no-winner": "stopped", cancelled: "stopped", canceled: "stopped", aborted: "stopped",
};

/** Any status string as a `RunStatus`; a value nothing names reads as Unknown, never as a guess. */
export function runStatus(status: string): RunStatus {
  const key = status.trim().toLowerCase();
  if (Object.hasOwn(META, key)) return key as RunStatus;
  return Object.hasOwn(ALIASES, key) ? ALIASES[key] : "unknown";
}

/** Whether work is under way or held up. A step that is not started or was skipped is neither, so it never makes its run look busy. */
export const isOpen = (status: RunStatus | (string & {})): boolean => ["running", "waiting", "needs-you"].includes(runStatus(status));

/** The label, glyph and colour token for a status, in every surface. */
export function statusMeta(status: RunStatus | (string & {})): StatusMeta {
  return META[runStatus(status)];
}

/** Preserve a verified pass and distinguish quiet output from an approval request. */
export function runStateLabel(status: string) {
  if (status === "passed") return "Passed";
  if (status === "stalled") return "No recent output";
  return statusMeta(status).label;
}

export interface RunStatusIconProps extends Omit<LucideProps, "ref"> {
  status: RunStatus | (string & {});
}

/**
 * A status glyph on the icon grid, in its token colour and labelled with its
 * word. Pass `aria-hidden` where the label is already printed beside it.
 * Running breathes on `--motion-ambient`; reduced motion keeps the still glyph.
 */
export function RunStatusIcon({ status, className, style, ...props }: RunStatusIconProps) {
  const key = runStatus(status);
  const { label, icon: Icon, token } = META[key];
  const running = key === "running";
  return (
    <Icon
      role="img"
      aria-label={label}
      size={16}
      strokeWidth={1.75}
      data-run-status={key}
      className={cn("shrink-0", running && "animate-[tangle-breathe_var(--motion-ambient)_infinite] motion-reduce:animate-none", className)}
      style={{ color: `var(${token})`, ...style }}
      {...props}
    />
  );
}
