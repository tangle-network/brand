import { Fragment, useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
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
  return <div className="sr-ticket">
    <div className="sr-ticket-h">
      <span>Task</span>
      {repo && <span className="sr-ticket-repo"><b>{repo}</b>{task.repo?.ref && <> @{'\u00a0'}{task.repo.ref}</>}</span>}
    </div>
    <Prompt text={task.text} />
    {(skills.length > 0 || task.checks) && <div className="sr-ticket-f">
      {skills.map((skill) => <span key={skill} className="sr-skill">skill: {skill}</span>)}
      {task.checks && <span className="sr-ticket-checks">
        <span className="sr-cells" aria-hidden="true">{Array.from({ length: Math.min(task.checks.total, 60) }, (_, index) => <i key={index} data-ok={index < task.checks!.done || undefined} />)}</span>
        <span>{task.checks.done} of {task.checks.total} pass before</span>
      </span>}
    </div>}
  </div>;
}

type Route = { id: string; d: string };

/** The gap between two parallel wires, and the radius of a wire's corner. */
const LANE = 10, CORNER = 12;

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
    const ticket = el?.querySelector('.sr-ticket');
    if (!el || !matrix || !ticket) return;
    const inverse = matrix.inverse();
    const point = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(inverse);
    const bounds = el.getBoundingClientRect();
    const t = ticket.getBoundingClientRect();
    // A card scrolled out of the row has no wire, so many agents never draw a fan of wires off the edge.
    const cards = [...el.querySelectorAll<HTMLElement>('[data-run-slot]')].map((slot) => ({ id: slot.dataset.runSlot!, box: slot.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.left + box.width / 2 >= bounds.left && box.left + box.width / 2 <= bounds.right);
    const foot = point(t.left + t.width / 2, t.bottom - 2);
    const last = cards.length - 1;
    if (el.clientWidth < 640) {
      // Narrow: one riser per card down the left, each turning in to its own card.
      const rail = point(t.left + 14, 0).x;
      setWires(cards.map(({ id, box }, index) => {
        const x = rail + (last - index) * 8, end = point(box.left + 1, box.top + Math.min(28, box.height / 2));
        return { id, d: `M${x} ${foot.y} V${end.y - 10} Q${x} ${end.y} ${x + 10} ${end.y} H${end.x}` };
      }));
      return;
    }
    // Wide: parallel wires leave the ticket's foot, turn a square corner in their own lane and drop onto their card. On each
    // side the outermost card takes the top lane, so no two wires cross.
    const ends = cards.map(({ box }, index) => ({ x: foot.x + (index - last / 2) * LANE, end: point(box.left + box.width / 2, box.top + 1) }));
    const lefts = ends.filter(({ x, end }) => end.x < x).length;
    setWires(cards.map(({ id }, index) => {
      const { x, end } = ends[index], turn = end.x < x ? -CORNER : CORNER;
      if (Math.abs(end.x - x) < 2 * CORNER) return { id, d: `M${x} ${foot.y} V${end.y}` };
      const lane = foot.y + 16 + (index < lefts ? index : last - index) * LANE;
      return { id, d: `M${x} ${foot.y} V${lane - CORNER} Q${x} ${lane} ${x + turn} ${lane} H${end.x - turn} Q${end.x} ${lane} ${end.x} ${lane + CORNER} V${end.y}` };
    }));
  }, []);

  useLayoutEffect(() => {
    draw();
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    for (const node of el.querySelectorAll('.sr-ticket, [data-run-slot]')) observer.observe(node);
    const row = el.querySelector('.sr-fan-row');
    row?.addEventListener('scroll', draw, { passive: true });
    document.fonts?.ready.then(draw).catch(() => {});
    return () => { observer.disconnect(); row?.removeEventListener('scroll', draw); };
  }, [draw, runs]);

  // Wide, the wires split left and right of the ticket, so each side needs about half the lanes; narrow, every card has a riser.
  const room = { '--sr-lanes': Math.ceil(Math.min(runs.length, 8) / 2) + 1, '--sr-risers': runs.length } as CSSProperties;
  return <div className="sr-fan" data-look={look ?? 'spring'} ref={root} data-few={runs.length <= 3 || undefined} style={room}>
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
