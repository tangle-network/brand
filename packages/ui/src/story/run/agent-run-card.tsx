import { ProductMark } from '../../primitives/product-mark';
import { statusMeta, runStateLabel } from '../../run/status-meta';
import type { AgentRef } from '../agent';
import { runClock } from '../code/story-clock';
import { recordingStatus, runSeconds, runUsd, type AgentRunStatus } from './types';

export interface AgentRunCardProps {
  agent: AgentRef;
  sandboxId: string;
  status: AgentRunStatus;
  elapsedMs: number;
  /** Checks passed, for example 29 of 41 tests. Without it the bar shows that the agent is busy. */
  progress?: { done: number; total: number };
  costUsd?: number;
  lastLine?: string;
  selected?: boolean;
  /** Pressed when a reader pinned this run to the stage. */
  pinned?: boolean;
  onSelect?: () => void;
  /** A link instead of a button, for a product page that opens the sandbox. */
  href?: string;
  /** The live dot, the green bar and the clock still draw; nothing pulses. */
  still?: boolean;
  /** Draw the run's clock. Default true. With it off, the card says how far the run got and, once it ends, its result. */
  clock?: boolean;
  /** What the run achieved, shown in the clock's place once it ends. */
  result?: string;
  /** Draw the sandbox id under the bar. Default true. */
  sandbox?: boolean;
}

/** Draws a bar of cells when the total is small enough to count, otherwise a filled track. */
function Checks({ progress, status }: Pick<AgentRunCardProps, 'progress' | 'status'>) {
  // Without a count, a finished run fills its track: green when it passed, grey when it stopped, red when it failed.
  if (!progress) return <span className="sr-bar" data-busy={status === 'working' || undefined} data-status={status}>
    <i style={{ width: status === 'passed' || status === 'stopped' || status === 'failed' ? '100%' : undefined }} /></span>;
  const { done, total } = progress;
  if (total <= 60) {
    return <span className="sr-cells" aria-hidden="true">
      {Array.from({ length: total }, (_, index) => <i key={index} data-ok={index < done || undefined} />)}
    </span>;
  }
  return <span className="sr-bar"><i style={{ width: `${(done / Math.max(1, total)) * 100}%` }} /></span>;
}

/** One agent's run: its mark, how long it has run, the green bar of checks passed, the sandbox id and a status dot. */
export function AgentRunCard({ agent, sandboxId, status: inputStatus, elapsedMs, progress, costUsd, lastLine, selected, pinned, onSelect, href, still, clock = true, result, sandbox = true }: AgentRunCardProps) {
  const status = recordingStatus(inputStatus);
  const state = statusMeta(status);
  const stateLabel = runStateLabel(status);
  const ended = status === 'passed' || status === 'failed' || status === 'stopped';
  const time = ended ? runSeconds(elapsedMs) : runClock(elapsedMs);
  const corner = ended && result ? result : clock ? time : undefined;
  const checks = progress ? `${progress.done} of ${progress.total} checks pass` : '';
  const label = `${agent.name}, ${stateLabel.toLowerCase()}, ${time}${checks ? `, ${checks}` : ''}${ended && result ? `, ${result}` : ''}. Sandbox ${sandboxId}.`;
  const body = <>
    <span className="sr-card-h">
      <span className="sr-mark"><ProductMark name={agent.name} seed={agent.id} productId={agent.productId} src={agent.logo} size={26} decorative /></span>
      <strong>{agent.name}</strong>
      {corner && <time data-result={ended && result ? '' : undefined}>{corner}</time>}
    </span>
    <span className="sr-card-state"><i className="sr-lamp" aria-hidden="true" />{stateLabel}</span>
    <Checks progress={progress} status={status} />
    <span className="sr-card-f">
      <span className="sr-card-id">{sandbox ? sandboxId : ''}</span>
      {progress && <span className="sr-card-n">{progress.done}/{progress.total}</span>}
      {costUsd != null && <span className="sr-card-n">{runUsd(costUsd)}</span>}
    </span>
    {lastLine && <span className="sr-card-line">{lastLine}</span>}
  </>;
  const common = { className: 'sr-card', style: { '--sr-state': `var(${state.token})` } as React.CSSProperties, 'data-status': status, 'data-selected': selected || undefined, 'data-still': still || undefined, 'aria-label': label, title: label };
  if (href) return <a {...common} href={href}>{body}</a>;
  return <button type="button" {...common} aria-pressed={onSelect ? !!pinned : undefined} onClick={onSelect}>{body}</button>;
}
