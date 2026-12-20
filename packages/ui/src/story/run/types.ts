import type { ReactNode } from 'react';
import type { AgentRef } from '../agent';
import type { WireAppearance } from './wire';
import { runClock } from '../code/story-clock';

export type AgentRunStatus = 'starting' | 'working' | 'passed' | 'failed' | 'stalled' | 'stopped' | 'needs-you' | 'waiting' | 'running';

/** Keep the original recording vocabulary for existing clock and chart clients. */
export function recordingStatus(status: AgentRunStatus) {
  return status === 'running' ? 'working' : status === 'waiting' ? 'starting' : status;
}

/** What the terminal stage plays: a recording (asciinema v2) or a live terminal the product renders. */
export type RunTerminalSource =
  | { kind: 'cast'; src: string; inputs?: string[]; fromMs?: number }
  | { kind: 'live'; node: ReactNode };

/** One agent's run. Times are on one clock shared by the cards, the wires, the stage and the timeline. */
export interface AgentRun {
  id: string;
  agent: AgentRef;
  sandboxId: string;
  wire?: WireAppearance;
  /** When the run started on the shared clock, in ms. */
  startMs: number;
  /** When it ended. Leave it out while the run is still going. */
  endMs?: number;
  /** How the run ended. A live run passes its current status instead. */
  outcome?: 'passed' | 'failed' | 'stopped';
  /** The live status, which wins over the one worked out from the clock. */
  status?: AgentRunStatus;
  /** Checks passed so far. `steps` lists when the count changed, for a recording. */
  checks?: { total: number; done?: number; steps?: { atMs: number; done: number }[] };
  costUsd?: number;
  score?: number;
  /** What the run achieved, in a few words, shown once it ends: "5.9× faster", "no change". */
  result?: string;
  lastLine?: string;
  /** For live data: when the agent last printed, on the shared clock. Auto follow moves to the most recent. */
  lastOutputAtMs?: number;
  terminal?: RunTerminalSource;
  href?: string;
}

/** The task every run was given. */
export interface RunTask {
  /** Optional painted object for this assignment, hidden from assistive technology. */
  artwork?: string;
  /** The prompt exactly as typed, slash command and all. */
  text: string;
  repo?: { url: string; ref?: string };
  /** Skills the agents carry, drawn as chips. A `/name` in the text is highlighted. */
  skills?: string[];
  /** Checks that passed before any agent started, for example 2 of 41 tests. */
  checks?: { done: number; total: number };
}

/** A run's state at one moment of the shared clock. */
export interface RunState {
  status: AgentRunStatus;
  elapsedMs: number;
  progress?: { done: number; total: number };
}

export function runAt(run: AgentRun, clockMs: number): RunState {
  const end = run.endMs ?? Infinity;
  const status: AgentRunStatus = run.status ? recordingStatus(run.status) : (clockMs < run.startMs ? 'starting' : clockMs < end ? 'working' : run.outcome ?? 'passed');
  const elapsedMs = Math.max(0, Math.min(clockMs, end) - run.startMs);
  let progress: RunState['progress'];
  if (run.checks) {
    const step = run.checks.steps?.filter((s) => s.atMs <= clockMs).at(-1);
    progress = { total: run.checks.total, done: step?.done ?? run.checks.done ?? 0 };
  }
  return { status, elapsedMs, progress };
}

/** Live mode: a run keeps the stage while it printed within this long. */
export const FOLLOW_QUIET_MS = 8_000;
/** Live mode: a run stays on the stage at least this long before auto follow may cut away. */
export const FOLLOW_HOLD_MS = 6_000;

/** The run the stage shows when nobody has picked one. It stays on the current run while it works. After that it cuts to
 * the running run that finishes next and still has a few seconds to watch. With live runs (`lastOutputAtMs` set) it keeps
 * the current run while that run printed in the last 8 s, or has been on screen less than 6 s (`shownSinceMs`), and only
 * then moves to the run that printed last, so several agents printing at once never make the stage flicker. */
export function followRun(runs: AgentRun[], clockMs: number, currentId?: string, shownSinceMs?: number): string | undefined {
  const current = runs.find((run) => run.id === currentId);
  const live = runs.filter((run) => runAt(run, clockMs).status === 'working');
  const working = current && runAt(current, clockMs).status === 'working';
  if (live.some((run) => run.lastOutputAtMs != null)) {
    if (working) {
      const printing = current.lastOutputAtMs != null && clockMs - current.lastOutputAtMs < FOLLOW_QUIET_MS;
      const fresh = shownSinceMs != null && clockMs - shownSinceMs < FOLLOW_HOLD_MS;
      if (printing || fresh) return current.id;
    }
    return [...live].sort((a, b) => (b.lastOutputAtMs ?? -1) - (a.lastOutputAtMs ?? -1))[0].id;
  }
  if (working) return current.id;
  const next = [...live].sort((a, b) => (a.endMs ?? Infinity) - (b.endMs ?? Infinity));
  const chosen = next.find((run) => (run.endMs ?? Infinity) - clockMs > 6000) ?? next.at(-1);
  if (chosen) return chosen.id;
  if (current) return current.id;
  return [...runs].sort((a, b) => (b.endMs ?? 0) - (a.endMs ?? 0))[0]?.id;
}

export const runSeconds = (ms: number) => ms < 60_000 ? `${(Math.floor(ms / 100) / 10).toFixed(1)} s` : runClock(ms);
export const runUsd = (usd: number) => usd >= 1 ? `$${usd.toFixed(2)}` : `$${usd.toFixed(4)}`;
