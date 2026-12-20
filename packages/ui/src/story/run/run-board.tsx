import { useEffect, useState } from 'react';
import { RunFanout, type RunFanoutProps } from './run-fanout';
import { RunTimeline } from './run-timeline';
import { TerminalStage } from './terminal-stage';
import { followRun, type AgentRun, type RunTask } from './types';
import { useRunClock } from './use-run-clock';

export interface RunBoardProps extends Pick<RunFanoutProps, 'look' | 'wireFor'> {
  task: RunTask;
  runs: AgentRun[];
  /** Hold the clock at this time. Live pages pass their own clock here; stories use it to show one moment. */
  clockMs?: number;
  /** How long the finished run rests before it plays again. Default 4 s. */
  holdMs?: number;
  /** The run on the stage first. Default: the one auto follow picks. */
  initialId?: string;
  /** Draw the timeline under the stage. Default true. */
  timeline?: boolean;
  scoreLabel?: string;
  formatScore?: (score: number) => string;
  /** Draw each run's terminal as a small picture in its timeline bar. */
  thumbs?: boolean;
  onActiveChange?: (id: string) => void;
  /** Draw running clocks on the cards and the stage. Default true. */
  clock?: boolean;
  /** Draw the sandbox id on the stage. Default true. */
  sandbox?: boolean;
}

/** One task fanned out to several agents: the ticket wired to each agent's card, the big terminal that follows whichever
 * agent is working (or the one a reader picks), and the timeline, all on one clock. It plays when in view and loops. */
export function RunBoard({ task, runs, look, wireFor, clockMs: fixed, holdMs, initialId, timeline = true, scoreLabel, formatScore, thumbs, onActiveChange, clock = true, sandbox = true }: RunBoardProps) {
  const endMs = Math.max(0, ...runs.map((run) => run.endMs ?? 0));
  const { ref, clockMs, still } = useRunClock({ endMs, holdMs, atMs: fixed });
  const [pinnedId, setPinnedId] = useState<string>();
  const [auto, setAuto] = useState<{ id?: string; sinceMs: number }>({ id: initialId ?? runs[0]?.id, sinceMs: 0 });
  useEffect(() => {
    if (pinnedId) return;
    setAuto((current) => {
      const id = clockMs < 50 ? initialId ?? runs[0]?.id : followRun(runs, clockMs, current.id, current.sinceMs);
      return id === current.id ? current : { id, sinceMs: clockMs };
    });
  }, [clockMs, pinnedId, runs, initialId]);
  const autoId = auto.id;
  const activeId = pinnedId ?? autoId;
  useEffect(() => { if (activeId) onActiveChange?.(activeId); }, [activeId, onActiveChange]);
  const pick = (id: string) => setPinnedId((current) => (current === id ? undefined : id));
  return <div className="sr" ref={ref}>
    <RunFanout look={look} wireFor={wireFor} task={task} runs={runs} clockMs={clockMs} activeId={activeId} pinnedId={pinnedId} onSelect={pick} still={still} clock={clock} sandbox={sandbox} />
    <TerminalStage runs={runs} prompt={task.text} activeId={activeId} clockMs={clockMs} pinned={!!pinnedId} onFollow={() => setPinnedId(undefined)}
      clock={clock} sandbox={sandbox} />
    {timeline && <RunTimeline runs={runs} clockMs={clockMs} activeId={activeId} onSelect={pick} scoreLabel={scoreLabel} formatScore={formatScore} thumbs={thumbs} />}
  </div>;
}
