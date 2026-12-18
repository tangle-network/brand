import type { AgentRef } from '../agent';
import { runAt, runSeconds, runUsd, type AgentRun } from './types';

export interface RunTimelineProps {
  runs: AgentRun[];
  /** The shared clock, in ms; the playhead stands here. */
  clockMs: number;
  activeId?: string;
  onSelect?: (id: string) => void;
  /** The length of the axis. Default: the last end, rounded up to a tidy step. */
  axisMs?: number;
  /** Heading of the score column, for example "Eval". The column shows only when a run has a score. */
  scoreLabel?: string;
  /** Shows a score, for example as a percentage. */
  formatScore?: (score: number) => string;
}

const STEPS = [5_000, 10_000, 15_000, 20_000, 30_000, 60_000, 120_000, 300_000, 600_000, 900_000, 1_800_000, 3_600_000];
function axisOf(ms: number) {
  const step = STEPS.find((s) => ms / s <= 6) ?? 3_600_000;
  return { step, end: Math.max(step, Math.ceil(ms / step) * step) };
}
const tick = (ms: number) => ms < 60_000 ? `${ms / 1000} s` : ms < 3_600_000 ? `${Math.floor(ms / 60_000)}:${String((ms / 1000) % 60).padStart(2, '0')}` : `${ms / 3_600_000} h`;

/** When each run started and finished, on one axis, grouped by agent, with the playhead on the shared clock. Click a bar to
 * put that run on the stage. With many runs it scrolls. */
export function RunTimeline({ runs, clockMs, activeId, onSelect, axisMs, scoreLabel = 'Score', formatScore = (score) => `${Math.round(score * 100)}%` }: RunTimelineProps) {
  const last = Math.max(1, ...runs.map((run) => run.endMs ?? Math.max(clockMs, run.startMs)));
  const { step, end } = axisOf(axisMs ?? last * 1.12);
  const pct = (ms: number) => `${(Math.min(end, Math.max(0, ms)) / end) * 100}%`;
  const groups = new Map<string, { agent: AgentRef; runs: AgentRun[] }>();
  for (const run of runs) {
    const group = groups.get(run.agent.id) ?? { agent: run.agent, runs: [] };
    group.runs.push(run);
    groups.set(run.agent.id, group);
  }
  const scored = runs.some((run) => run.score != null);
  const ticks = Array.from({ length: Math.floor(end / step) + 1 }, (_, index) => index * step);
  return <div className="sr-tl" data-scored={scored || undefined} role="group" aria-label="When each run started and finished">
    <div className="sr-tl-scroll">
      <div className="sr-tl-grid sr-tl-head">
        <span>Agent</span>
        <div className="sr-tl-axis" aria-hidden="true">{ticks.map((ms) => <span key={ms} style={{ left: pct(ms) }}>{tick(ms)}</span>)}</div>
        {scored && <span className="sr-tl-num">{scoreLabel}</span>}
        <span className="sr-tl-num">Cost</span>
      </div>
      <div className="sr-tl-body">
        {[...groups.values()].map(({ agent, runs: list }) => <div key={agent.id} className="sr-tl-group">
          {list.map((run, index) => {
            const state = runAt(run, clockMs);
            const done = state.status === 'passed' || state.status === 'failed' || state.status === 'stopped';
            const reached = Math.min(clockMs, run.endMs ?? clockMs);
            const label = `${agent.name}${list.length > 1 ? ` run ${index + 1}` : ''}: ${state.status}, ${runSeconds(state.elapsedMs)}${run.costUsd != null && done ? `, ${runUsd(run.costUsd)}` : ''}. Show its terminal.`;
            return <div key={run.id} className="sr-tl-grid sr-tl-row" data-active={run.id === activeId || undefined}>
              {index === 0 ? <span className="sr-tl-who"><img src={agent.logo} alt="" /><span><b>{agent.name}</b>{agent.model && <small>{agent.model.name}</small>}</span></span> : <span />}
              <div className="sr-tl-track">
                {ticks.map((ms) => <i key={ms} className="sr-tl-tick" style={{ left: pct(ms) }} aria-hidden="true" />)}
                <button type="button" className="sr-tl-bar" data-status={state.status} aria-label={label} aria-pressed={run.id === activeId}
                  style={{ left: pct(run.startMs), width: pct((run.endMs ?? Math.max(clockMs, run.startMs)) - run.startMs) }} onClick={() => onSelect?.(run.id)}>
                  <i style={{ width: run.endMs != null ? `${(Math.max(0, reached - run.startMs) / Math.max(1, run.endMs - run.startMs)) * 100}%` : '100%' }} />
                  {done && <em>{runSeconds(state.elapsedMs)}</em>}
                </button>
              </div>
              {scored && <span className="sr-tl-num">{run.score != null && done ? formatScore(run.score) : ''}</span>}
              <span className="sr-tl-num">{run.costUsd != null && done ? runUsd(run.costUsd) : ''}</span>
            </div>;
          })}
        </div>)}
        <div className="sr-tl-grid sr-tl-play" aria-hidden="true"><span /><div className="sr-tl-track"><i className="sr-tl-head-line" style={{ left: pct(clockMs) }} /></div>{scored && <span />}<span /></div>
      </div>
    </div>
  </div>;
}
