"use client";

import type { ReactNode } from "react";
import { Button } from "../primitives/button";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { Progress, type ProgressSegmentTone } from "../primitives/progress";
import { cn } from "../lib/utils";

/** What one part of a context window holds. */
export type ContextPartKind =
  | "instructions"
  | "tools"
  | "files"
  | "conversation"
  | "carried"
  | "tool-output"
  | "answer"
  | "other";

export interface ContextPart {
  kind: ContextPartKind;
  tokens: number;
  /** True when the runner reported this count. Otherwise it is an estimate and reads with "≈". */
  exact?: boolean;
  /** Replaces the kind's own name, such as "Disco's instructions". */
  label?: string;
  /** One short line under the name, such as the files read. */
  detail?: string;
}

/** The answer's use of the provider's prompt cache. Absent fields were not reported. */
export interface ContextCache {
  /** Tokens the provider read from its cache. */
  read?: number;
  /** Tokens the provider wrote to its cache. */
  write?: number;
  /** Input tokens read in full, neither from nor into the cache. */
  fresh?: number;
  /** What the answer cost, as recorded. */
  costUsd?: number;
}

/** A chat that moved to another runner. The conversation can move; a provider's cache cannot. */
export interface ContextHandoff {
  /** The runner that answered before. */
  from: string;
  /** Turns sent along as text because this runner had not seen them. */
  carriedTurns: number;
  carriedTokens?: number;
  /** True when this runner's own session already held the chat's earlier turns (a return, not a first visit). */
  returning?: boolean;
  /** Older turns left out because the carried text has a size limit. */
  leftOut?: number;
}

/** A runner that summarized earlier turns to make room. */
export interface ContextCompaction {
  /** Tokens the window held before the summary. */
  before?: number;
  /** Tokens after. */
  after?: number;
}

/** What one answer's context window held, at its last model request. */
export interface ContextWindowReading {
  /** The runner's display name, such as "OpenCode". */
  runner?: string;
  /** The model's display name. */
  model?: string;
  /** The model's context window, in tokens. */
  window?: number;
  /** Tokens the window held: the last request's prompt and its answer. */
  used?: number;
  /** True when `used` is the runner's own count. */
  usedExact?: boolean;
  parts?: readonly ContextPart[];
  cache?: ContextCache;
  handoff?: ContextHandoff;
  compaction?: ContextCompaction;
  /** How estimates were made, such as "about 4 characters a token". */
  estimate?: string;
}

export interface ContextMeterProps {
  reading: ContextWindowReading;
  /** Open the breakdown on first render (stories and pictures). */
  defaultOpen?: boolean;
  /** Where the breakdown opens; defaults to the document body. */
  container?: HTMLElement | null;
  className?: string;
}

const KINDS: Record<ContextPartKind, { name: string; tone: ProgressSegmentTone }> = {
  instructions: { name: "Instructions", tone: "violet" },
  tools: { name: "Tools", tone: "blue" },
  files: { name: "Files read", tone: "teal" },
  conversation: { name: "Earlier turns", tone: "pink" },
  carried: { name: "Carried from another runner", tone: "orange" },
  "tool-output": { name: "Tool output", tone: "cyan" },
  answer: { name: "This answer", tone: "lime" },
  other: { name: "Runner's own prompt and other", tone: "brown" },
};

/** A share of the window at which a runner may soon summarize or drop older turns. */
const NEAR_FULL = 0.85;

/** 950, 3.4k, 38.2k, 200k, 1.05M. */
export function formatTokens(count: number): string {
  const n = Math.max(0, Math.round(count));
  if (n < 1000) return String(n);
  if (n < 100_000) return `${Number((n / 1000).toFixed(1))}k`;
  if (n < 1_000_000) return `${Math.round(n / 1000)}k`;
  return `${Number((n / 1_000_000).toFixed(2))}M`;
}

const usd = (amount: number) => amount < 0.01 && amount > 0
  ? `$${amount.toFixed(4)}`
  : `$${amount.toFixed(2)}`;

function known(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

const turns = (count: number) => `${count} ${count === 1 ? "turn" : "turns"}`;
const were = (count: number) => (count === 1 ? "was" : "were");

/** The carried-over line: what moved as text, and whether this provider's cache was read. */
function handoffSentence({ handoff, runner, cache }: ContextWindowReading): string {
  if (!handoff) return "";
  const { from, carriedTurns, carriedTokens, returning, leftOut } = handoff;
  const size = known(carriedTokens) ? ` (≈${formatTokens(carriedTokens)} tokens)` : "";
  const moved = returning
    ? `Back in ${runner ?? "this runner"} after ${from}. Its own session still held the earlier turns`
      + (carriedTurns > 0 ? `, and ${turns(carriedTurns)} from ${from} ${were(carriedTurns)} carried over.` : ".")
    : `Moved from ${from}. ${carriedTurns} earlier ${carriedTurns === 1 ? "turn was" : "turns were"} carried over as text${size}.`;
  const dropped = leftOut ? ` ${leftOut} older ${leftOut === 1 ? "turn was" : "turns were"} left out to fit.` : "";
  const read = cache?.read;
  const cached = known(read) && read > 0 ? ` ${formatTokens(read)} tokens were read from this provider's cache.`
    : returning ? "" : known(read) ? ` The cache started cold: ${from}'s provider keeps its own cache.`
    : ` ${from}'s provider cache does not move with the chat.`;
  return moved + dropped + cached;
}

/** The meter's reading as one plain sentence, for its accessible name and the panel's heading. */
export function contextSummary(reading: ContextWindowReading): string {
  const { used, window } = reading;
  if (!known(used)) return "Context not reported";
  const approx = reading.usedExact ? "" : "about ";
  if (!known(window) || window === 0) return `${approx}${formatTokens(used)} tokens in context`;
  return `${approx}${formatTokens(used)} of ${formatTokens(window)} tokens, ${Math.round((used / window) * 100)}%`;
}

function Ring({ share, warn, empty }: { share: number; warn: boolean; empty: boolean }) {
  const r = 6;
  const circumference = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, share)) * circumference;
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[1.05em] shrink-0 -rotate-90 overflow-visible">
      <circle cx="8" cy="8" r={r} fill="none" strokeWidth="2.5" className="stroke-[color-mix(in_srgb,currentColor_28%,transparent)]" strokeDasharray={empty ? "2 2.2" : undefined} />
      {!empty && (
        <circle
          cx="8" cy="8" r={r} fill="none" strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={`${Math.max(filled, 1.2)} ${circumference}`}
          className={warn ? "stroke-[var(--surface-warning-text)]" : "stroke-[hsl(var(--primary))]"}
        />
      )}
    </svg>
  );
}

function Line({ children, tone }: { children: ReactNode; tone?: "warning" }) {
  return (
    <p
      className={cn(
        "rounded-lg border px-3 py-2 text-sm leading-5",
        tone === "warning"
          ? "border-[var(--surface-warning-border)] bg-[var(--surface-warning-bg)] text-[var(--surface-warning-text)]"
          : "border-border bg-[color-mix(in_srgb,hsl(var(--primary))_7%,transparent)] text-foreground",
      )}
    >
      {children}
    </p>
  );
}

/**
 * How full an answer's context window was, on the answer's byline. A small ring and "38.2k of 200k" open a panel
 * with what the window held (instructions, tools, files, earlier turns, tool output), the provider's cache for this
 * answer, and, after a change of runner, what was carried over. Counts a runner reported read as written; estimates
 * read with "≈". The panel never implies that a provider's cache moved with the chat: a new runner starts cold.
 */
export function ContextMeter({ reading, defaultOpen, container, className }: ContextMeterProps) {
  const { used, window, parts = [], cache, handoff, compaction } = reading;
  const reported = known(used);
  const share = reported && known(window) && window > 0 ? used / window : 0;
  const near = share >= NEAR_FULL;
  const label = !reported ? "Context" : known(window) && window > 0
    ? `${reading.usedExact ? "" : "≈"}${formatTokens(used)} of ${formatTokens(window)}`
    : `${reading.usedExact ? "" : "≈"}${formatTokens(used)}`;
  const shown = parts.filter(part => known(part.tokens) && part.tokens > 0);
  const estimated = shown.some(part => !part.exact) || (reported && !reading.usedExact);
  const segments = shown.map(part => ({ value: part.tokens, tone: KINDS[part.kind].tone, label: part.label ?? KINDS[part.kind].name }));
  const scale = known(window) && window > 0 ? window : Math.max(1, used ?? 0, shown.reduce((sum, part) => sum + part.tokens, 0));
  const where = [reading.model, reading.runner && `in ${reading.runner}`].filter(Boolean).join(" ");

  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="bare"
          data-context-meter=""
          data-near-full={near ? "" : undefined}
          aria-label={`Context window: ${contextSummary(reading)}. Show what it held.`}
          className={cn(
            "relative inline-flex min-h-6 items-center gap-1.5 rounded-full px-1.5 tabular-nums text-muted-foreground hover:text-foreground pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 pointer-coarse:before:content-['']",
            near && "text-[var(--surface-warning-text)] hover:text-[var(--surface-warning-text)]",
            className,
          )}
        >
          <Ring share={share} warn={near} empty={!reported} />
          <span>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" container={container} data-context-panel="" className="grid w-[22rem] gap-3">
        <div className="grid gap-0.5">
          <p className="text-sm font-semibold leading-5 text-foreground">Context window</p>
          <p className="text-sm leading-5 tabular-nums text-muted-foreground">
            {reported ? contextSummary(reading) : `${reading.runner ?? "This runner"} did not report what its context held for this answer.`}
            {where && <><br />{where}</>}
          </p>
        </div>

        {segments.length > 0 && (
          <Progress
            aria-label="What the context window held"
            segments={segments}
            max={scale}
            className="h-2.5 shadow-[inset_0_1px_2px_color-mix(in_srgb,black_22%,transparent)]"
          />
        )}

        {near && reported && (
          <Line tone="warning">Nearly full. The runner may summarize or drop older turns on the next answer.</Line>
        )}

        {shown.length > 0 && (
          <ul className="grid gap-1.5" aria-label="Parts of the context window">
            {shown.map((part, index) => (
              <li key={`${part.kind}-${index}`} className="grid grid-cols-[0.75rem_minmax(0,1fr)_auto] items-start gap-x-2 text-sm leading-5">
                <span
                  data-tone={KINDS[part.kind].tone}
                  aria-hidden="true"
                  className="mt-1 size-3 rounded-[0.25rem] shadow-[inset_0_1px_0_color-mix(in_srgb,white_30%,transparent)]"
                  style={{ backgroundColor: "var(--tone-icon)" }}
                />
                <span className="min-w-0">
                  <span className="text-foreground">{part.label ?? KINDS[part.kind].name}</span>
                  {part.detail && <span className="block truncate text-muted-foreground" title={part.detail}>{part.detail}</span>}
                </span>
                <span className="tabular-nums text-foreground">
                  {part.exact ? "" : <><span className="sr-only">about </span><span className="text-muted-foreground" aria-hidden="true">≈</span></>}
                  {formatTokens(part.tokens)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {cache && (known(cache.read) || known(cache.write) || known(cache.fresh)) && (
          <div className="grid gap-1 border-t border-border pt-3 text-sm leading-5">
            <span className="font-medium text-foreground">Provider cache for this answer</span>
            <dl className="grid grid-cols-3 gap-2 tabular-nums">
              {[
                ["From cache", cache.read],
                ["Into cache", cache.write],
                ["Fresh", cache.fresh],
              ].map(([name, value]) => (
                <div key={name as string} className="min-w-0 rounded-lg bg-muted/60 px-2 py-1.5">
                  <dt className="text-muted-foreground">{name as string}</dt>
                  <dd className="text-foreground">{known(value as number | undefined) ? formatTokens(value as number) : "Not reported"}</dd>
                </div>
              ))}
            </dl>
            {known(cache.costUsd) && <span className="text-muted-foreground">This answer cost {usd(cache.costUsd)}.</span>}
          </div>
        )}

        {handoff && <Line>{handoffSentence(reading)}</Line>}

        {compaction && (
          <Line>
            The runner summarized earlier turns to make room
            {known(compaction.before) && known(compaction.after)
              ? `: ${formatTokens(compaction.before)} became ${formatTokens(compaction.after)}.`
              : "."}
          </Line>
        )}

        {estimated && (
          <p className="text-sm leading-5 text-muted-foreground">
            ≈ estimated{reading.estimate ? ` at ${reading.estimate}` : ""}. Other counts are the runner's own.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
