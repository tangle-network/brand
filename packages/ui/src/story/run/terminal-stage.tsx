import { useEffect, useRef, useState } from 'react';
import type { ITheme } from '@xterm/xterm';
import { TerminalReplay } from '../../marketing/terminal-replay';
import { runAt, runClock, runSeconds, type AgentRun } from './types';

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
}

const NARROW_WIDTH = 820;

/** The ink palette: near-black ground, lilac prompt, soft colours that read on it. */
export const INK_THEME: ITheme = {
  foreground: '#c8c8d0', cursor: '#06070d', cursorAccent: '#06070d', selectionBackground: '#211e46',
  black: '#1a1b20', red: '#ff8a8a', green: '#7ee2b8', yellow: '#f0dcb8', blue: '#9ab8ff', magenta: '#dcbcf8', cyan: '#9fe0f0', white: '#c8c8d0',
  brightBlack: '#6b6b7a', brightRed: '#ffb0b0', brightGreen: '#a6eccf', brightYellow: '#f7e6c4', brightBlue: '#b1a9ff', brightMagenta: '#e6d0fb',
  brightCyan: '#c4e2f3', brightWhite: '#eeeef0',
};

function statusLine(run: AgentRun, clockMs: number) {
  const state = runAt(run, clockMs);
  const checks = state.progress ? `${state.progress.done} of ${state.progress.total} pass · ` : '';
  if (state.status === 'passed') return `${checks || 'passed · '}${runSeconds(state.elapsedMs)}`;
  if (state.status === 'failed' || state.status === 'stopped') return `${state.status} · ${checks}${runSeconds(state.elapsedMs)}`;
  if (state.status === 'working') return `working · ${runClock(state.elapsedMs)}`;
  return state.status === 'stalled' ? 'no output for 15 minutes' : 'starting';
}

/** One agent's terminal, large. A recording plays on the shared clock; a live terminal is whatever the product passes in,
 * such as sandbox-ui's TerminalView in watch-only mode. There are no transport controls. */
export function TerminalStage({ runs, activeId, clockMs, pinned, onFollow, rows = 32 }: TerminalStageProps) {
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
  const fontSize = width >= 1040 ? 15 : width >= 720 ? 13 : 11;
  // A phone keeps the recording at a readable size and scrolls it sideways, instead of shrinking 120 columns to fit.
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
      <span className="sr-stage-id">{run.sandboxId}</span>
      <span className="sr-stage-st" data-status={state.status}><i aria-hidden="true" />{statusLine(run, clockMs)}</span>
      {pinned && onFollow && <button type="button" className="sr-stage-follow" onClick={onFollow}>Follow the run</button>}
    </header>
    <div className="sr-stage-screen" ref={box} data-cut={cut || undefined} data-narrow={narrow || undefined} style={{ minHeight: Math.ceil(rows * fontSize * 1.2) + 32 }}>
      {source?.kind === 'cast' && width > 0 && <div className="sr-stage-wide" style={narrow ? { width: NARROW_WIDTH } : undefined}>
        <TerminalReplay key={`${run.id}-${fontSize}`} src={source.src} inputs={source.inputs} title={`${run.agent.name} in ${run.sandboxId}`}
          positionMs={position} fontSize={fontSize} theme={INK_THEME} />
      </div>}
      {source?.kind === 'live' && source.node}
      {!source && <p className="sr-stage-empty">No terminal for this run.</p>}
    </div>
  </section>;
}
