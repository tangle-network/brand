import { Fragment, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Sprite, spriteFor } from '../../primitives/sprite';
import { AgentRunCard } from './agent-run-card';
import { Wire, type WireAppearance } from './wire';
import { runAt, type AgentRun, type RunTask, type RunState } from './types';

export interface RunFanoutProps {
  task: RunTask;
  look?: WireAppearance['look'];
  wireFor?: (run: AgentRun, state: RunState) => WireAppearance;
  runs: AgentRun[];
  /** The shared clock, in ms. */
  clockMs: number;
  /** The run the stage shows. */
  activeId?: string;
  /** The run a reader pinned, if any. */
  pinnedId?: string;
  /** Called with the run a reader clicked, on its card or its wire. */
  onSelect?: (id: string) => void;
  /** Reduced motion: the wires stay lit and still. */
  still?: boolean;
  /** Draw each card's clock. Default true. */
  clock?: boolean;
  /** Draw each card's sandbox id. Default true. */
  sandbox?: boolean;
}

/** The prompt with any slash command drawn as a chip, so `/be-ambitious` reads at a glance. */
function Prompt({ text }: { text: string }) {
  const parts = text.split(/(^|\s)(\/[a-z][\w-]*)/g);
  const out: ReactNode[] = [];
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index];
    if (part?.startsWith('/') && /^\/[a-z][\w-]*$/.test(part)) out.push(<b key={index} className="sr-slash">{part}</b>);
    else if (part) out.push(<Fragment key={index}>{part}</Fragment>);
  }
  return <p className="sr-ticket-p">{out}</p>;
}

function Ticket({ task }: { task: RunTask }) {
  // A skill the prompt already calls as `/name` is drawn once, as the slash chip in the text.
  const skills = (task.skills ?? []).filter((skill) => !new RegExp(`(^|\\s)/${skill.replace(/[^\w-]/g, '')}(\\s|$)`).test(task.text));
  const repo = task.repo && task.repo.url.replace(/^https?:\/\/(www\.)?github\.com\//, '').replace(/\.git$/, '');
  return <div className="sr-ticket" data-ticket>
    {task.artwork ? <img className="sr-ticket-art" src={task.artwork} alt="" /> : <Sprite name={spriteFor("run")} size={96} className="sr-ticket-art" />}
    <div className="sr-ticket-h">
      <span>Assignment</span>
      {repo && <span className="sr-ticket-repo"><b>{repo}</b>{task.repo?.ref && <> @ {task.repo.ref}</>}</span>}
    </div>
    <Prompt text={task.text} />
    {(skills.length > 0 || task.checks) && <div className="sr-ticket-f">
      {skills.map((skill) => <span key={skill} className="sr-skill">{skill}</span>)}
      {task.checks && <span className="sr-ticket-checks">
        <span className="sr-cells" aria-hidden="true">{Array.from({ length: Math.min(task.checks.total, 60) }, (_, index) => <i key={index} data-ok={index < task.checks!.done || undefined} />)}</span>
        <span>{task.checks.done} of {task.checks.total} passed before the run</span>
      </span>}
    </div>}
  </div>;
}

type Route = { id: string; d: string };

/** The task, wired to one card per agent. A wire carries a moving pulse while its agent works; clicking a wire or a card picks
 * the run the stage shows. Wide, the cards sit in one row (scrolling sideways when there are many); narrow, they stack and
 * the wires come down a riser on the left. */
export function RunFanout({ task, runs, clockMs, activeId, pinnedId, onSelect, still, look, wireFor, clock = true, sandbox = true }: RunFanoutProps) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [wires, setWires] = useState<Route[]>([]);

  const draw = useCallback(() => {
    const el = root.current;
    const matrix = svg.current?.getScreenCTM();
    const ticket = el?.querySelector('[data-ticket]');
    if (!el || !matrix || !ticket) return;
    const inverse = matrix.inverse();
    const point = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(inverse);
    const bounds = el.getBoundingClientRect();
    const t = ticket.getBoundingClientRect();
    const start = point(t.left + t.width / 2, t.bottom);
    const narrow = el.clientWidth < 640;
    const routes: Route[] = [];
    for (const slot of el.querySelectorAll<HTMLElement>('[data-run-slot]')) {
      const c = slot.getBoundingClientRect();
      const mid = c.left + c.width / 2;
      if (mid < bounds.left || mid > bounds.right || !c.width) continue;
      const end = narrow ? point(c.left, c.top + c.height / 2) : point(mid, c.top);
      let d: string;
      if (narrow) {
        const rail = end.x - 20;
        // Leave the ticket below its face, then share a riser outside the cards.
        d = `M${start.x} ${start.y} C${start.x} ${start.y + 28}, ${rail} ${start.y + 2}, ${rail} ${start.y + 36} V${end.y - 20} Q${rail} ${end.y} ${end.x} ${end.y}`;
      } else {
        const bend = (start.y + end.y) / 2;
        d = `M${start.x} ${start.y} C${start.x} ${bend + 12}, ${end.x} ${bend - 12}, ${end.x} ${end.y}`;
      }
      routes.push({ id: slot.dataset.runSlot!, d });
    }
    setWires(routes);
  }, []);

  useLayoutEffect(() => {
    draw();
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    for (const node of el.querySelectorAll('[data-ticket], [data-run-slot]')) observer.observe(node);
    const row = el.querySelector('.sr-fan-row');
    row?.addEventListener('scroll', draw, { passive: true });
    document.fonts?.ready.then(draw).catch(() => {});
    return () => { observer.disconnect(); row?.removeEventListener('scroll', draw); };
  }, [draw, runs]);

  return <div className="sr-fan" data-look={look ?? 'spring'} ref={root} data-few={runs.length <= 3 || undefined}>
    <svg ref={svg} className="sr-wires" width="100%" height="100%" aria-hidden="true">
      {wires.map((wire) => {
        const run = runs.find((item) => item.id === wire.id);
        if (!run) return null;
        const state = runAt(run, clockMs);
        const on = wire.id === activeId;
        return <Wire key={wire.id} look={look} {...run.wire} {...wireFor?.(run, state)} data-run-wire={wire.id} d={wire.d} data-on={on || undefined} data-status={state.status}
          flow={state.status === 'working' ? 'forward' : 'off'} still={still}
          onClick={onSelect && (() => onSelect(wire.id))} />;
      })}
    </svg>
    <div className="sr-fan-head"><Ticket task={task} /></div>
    <div className="sr-fan-row" role="group" aria-label="Agents on this task">
      {runs.map((run) => {
        const state = runAt(run, clockMs);
        return <div key={run.id} className="sr-fan-slot" data-run-slot={run.id}>
          <AgentRunCard agent={run.agent} sandboxId={run.sandboxId} status={state.status} elapsedMs={state.elapsedMs} progress={state.progress}
            costUsd={state.status === 'passed' || state.status === 'failed' ? run.costUsd : undefined} lastLine={run.lastLine}
            selected={run.id === activeId} pinned={run.id === pinnedId} still={still} clock={clock} sandbox={sandbox} result={run.result} href={onSelect ? undefined : run.href}
            onSelect={onSelect ? () => onSelect(run.id) : undefined} />
        </div>;
      })}
    </div>
  </div>;
}
