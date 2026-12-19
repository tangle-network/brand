import { useEffect, useRef, useState } from 'react';
import type { ITheme } from '@xterm/xterm';
import { TerminalReplay } from '../../marketing/terminal-replay';
import { runClock } from '../code/story-clock';
import { runAt, runSeconds, type AgentRun } from './types';
import { DIFF_TINTS } from '../terminal-colors';

export interface TerminalStageProps {
  runs: AgentRun[];
  /** The run on the stage. */
  activeId?: string;
  /** The shared clock, in ms. */
  clockMs: number;
  /** Set when a reader pinned the run; the stage then offers to follow the run again. */
  pinned?: boolean;
  /** Called when the reader asks to follow the run again. */
  onFollow?: () => void;
  /** Rows the recordings were made with. Default 32. */
  rows?: number;
  /** The task as typed. It stays readable on one wrapping line above the terminal, whatever the terminal has scrolled to. */
  prompt?: string;
  /** Draw the run's clock in the header. Default true. A page that lets the terminal and its progress carry the time turns it off. */
  clock?: boolean;
  /** Draw the sandbox id in the header. Default true. It stays in the terminal's accessible name either way. */
  sandbox?: boolean;
}

/** A phone never draws terminal text under this size: the recording keeps its columns and scrolls sideways instead. */
export const STAGE_MIN_FONT_PX = 12;

/** The ink palette: near-black ground, lilac prompt, soft colours that read on it. */
export const INK_THEME: ITheme = {
  foreground: '#c8c8d0', cursor: '#06070d', cursorAccent: '#06070d', selectionBackground: '#211e46',
  black: '#1a1b20', red: '#ff8a8a', green: '#7ee2b8', yellow: '#f0dcb8', blue: '#9ab8ff', magenta: '#dcbcf8', cyan: '#9fe0f0', white: '#c8c8d0',
  brightBlack: '#6b6b7a', brightRed: '#ffb0b0', brightGreen: '#a6eccf', brightYellow: '#f7e6c4', brightBlue: '#b1a9ff', brightMagenta: '#e6d0fb',
  brightCyan: '#c4e2f3', brightWhite: '#eeeef0',
  extendedAnsi: DIFF_TINTS,
};

/** What the run is doing, and its time. The time is its own element so a narrow header can keep it when the words go. */
function statusLine(run: AgentRun, clockMs: number): [string, string] {
  const state = runAt(run, clockMs);
  const checks = state.progress ? `${state.progress.done} of ${state.progress.total} pass` : '';
  const done = state.status === 'passed' || state.status === 'failed' || state.status === 'stopped';
  const time = done ? runSeconds(state.elapsedMs) : state.status === 'working' ? runClock(state.elapsedMs) : '';
  if (done && run.result) return [run.result, time];
  if (state.status === 'passed') return [checks || 'passed', time];
  if (done) return [checks ? `${state.status} · ${checks}` : state.status, time];
  if (state.status === 'working') return [checks ? `working · ${checks}` : 'working', time];
  return [state.status === 'stalled' ? 'no output for 15 minutes' : 'starting', time];
}

/** One agent's terminal, large. A recording plays on the shared clock; a live terminal is whatever the product passes in,
 * such as sandbox-ui's TerminalView in watch-only mode. There are no transport controls. */
export function TerminalStage({ runs, activeId, clockMs, pinned, onFollow, rows = 32, prompt, clock = true, sandbox = true }: TerminalStageProps) {
  const run = runs.find((item) => item.id === activeId) ?? runs[0];
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [cut, setCut] = useState(false);
  const shown = useRef(run?.id);
  useEffect(() => {
    if (!run || shown.current === run.id) return;
    shown.current = run.id;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setCut(true);
    const timer = setTimeout(() => setCut(false), 180);
    return () => clearTimeout(timer);
  }, [run?.id]);
  if (!run) return null;
  const state = runAt(run, clockMs);
  const [what, time] = statusLine(run, clockMs);
  const fontSize = width >= 1040 ? 15 : width >= 720 ? 13 : STAGE_MIN_FONT_PX;
  // A phone keeps the recording at a readable size and scrolls it sideways, instead of shrinking 120 columns to fit: the
  // wide box takes the recording's own width, so the replay never scales it down, and a fade on the right edge shows more.
  const narrow = width > 0 && width < 720;
  const source = run.terminal;
  const from = source?.kind === 'cast' ? source.fromMs ?? 0 : 0;
  const span = run.endMs != null ? run.endMs - run.startMs : Infinity;
  const position = from + Math.min(span, Math.max(0, clockMs - run.startMs));
  return <section className="sr-stage" data-code-scheme="dark" aria-label={`${run.agent.name}'s terminal`}>
    <header className="sr-stage-h">
      <img src={run.agent.logo} alt="" />
      <strong>{run.agent.name}</strong>
      {run.agent.model && <span className="sr-stage-model">{run.agent.model.name}</span>}
      {sandbox && <span className="sr-stage-id">{run.sandboxId}</span>}
      <span className="sr-stage-st" data-status={state.status}><i aria-hidden="true" /><span className="sr-stage-what">{what}</span>{clock && time && <time>{time}</time>}</span>
      {pinned && onFollow && <button type="button" className="sr-stage-follow" onClick={onFollow} aria-label="Follow the run" title="Follow the run">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 8h9M8 4.5 11.5 8 8 11.5M14 3v10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span>Follow the run</span>
      </button>}
    </header>
    {prompt && <p className="sr-stage-prompt"><b aria-hidden="true">❯ </b>{prompt}</p>}
    <div className="sr-stage-screen" ref={box} data-cut={cut || undefined} data-narrow={narrow || undefined} style={{ height: Math.ceil(rows * fontSize * 1.25) + 36 }}>
      {source?.kind === 'cast' && width > 0 && <div className="sr-stage-wide">
        <TerminalReplay key={`${run.id}-${fontSize}`} src={source.src} inputs={source.inputs} title={`${run.agent.name} in ${run.sandboxId}`}
          positionMs={position} fontSize={fontSize} theme={INK_THEME} />
      </div>}
      {source?.kind === 'live' && source.node}
      {!source && <p className="sr-stage-empty">No terminal for this run.</p>}
    </div>
  </section>;
}
