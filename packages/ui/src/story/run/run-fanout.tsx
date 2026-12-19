import { Fragment, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AgentRunCard } from './agent-run-card';
import { runAt, type AgentRun, type RunTask } from './types';

export interface RunFanoutProps {
  task: RunTask;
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
    <div className="sr-ticket-h">
      <span>Task</span>
      {repo && <span className="sr-ticket-repo"><b>{repo}</b>{task.repo?.ref && <> @ {task.repo.ref}</>}</span>}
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

type Wire = { id: string; d: string };

/** The task, wired to one card per agent. A wire carries a moving pulse while its agent works; clicking a wire or a card picks
 * the run the stage shows. Wide, the cards sit in one row (scrolling sideways when there are many); narrow, they stack and
 * the wires come down a riser on the left. */
export function RunFanout({ task, runs, clockMs, activeId, pinnedId, onSelect, still, clock = true, sandbox = true }: RunFanoutProps) {
  const root = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<{ list: Wire[]; width: number; height: number; narrow: boolean }>({ list: [], width: 0, height: 0, narrow: false });

  const draw = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const narrow = el.clientWidth < 640;
    const ticket = el.querySelector<HTMLElement>('[data-ticket]');
    const box = el.getBoundingClientRect();
    // A card scrolled out of the row has no wire, so many agents never draw a fan of wires off the edge.
    const slots = [...el.querySelectorAll<HTMLElement>('[data-run-slot]')].map((card, index) => ({ card, run: runs[index] }))
      .filter(({ card }) => { const r = card.getBoundingClientRect(), mid = r.left + r.width / 2; return mid >= box.left && mid <= box.right; });
    const cards = slots.map((slot) => slot.card);
    if (!ticket || !cards.length) return;
    const t = ticket.getBoundingClientRect();
    const rect = (card: HTMLElement) => card.getBoundingClientRect();
    const list: Wire[] = [];
    const yTop = t.bottom - box.top - 2;
    if (!narrow) {
      const gap = 10, R = 12, n = cards.length;
      const center = t.left - box.left + t.width / 2;
      const xs = cards.map((_, index) => center - ((n - 1) * gap) / 2 + index * gap);
      const xr = cards.map((card) => rect(card).left - box.left + rect(card).width / 2);
      const roof = rect(cards[0]).top - box.top + 1;
      const yA = yTop + 16;
      const left = cards.map((_, index) => index).filter((index) => xr[index] < xs[index]);
      const right = cards.map((_, index) => index).filter((index) => xr[index] >= xs[index]).reverse();
      const path = (index: number, k: number, dir: 1 | -1) => {
        const yh = yA + k * gap, x = xs[index], to = xr[index];
        if (Math.abs(to - x) < 2 * R) return `M${x} ${yTop} V${roof}`;
        return `M${x} ${yTop} V${yh - R} Q${x} ${yh} ${x + dir * R} ${yh} H${to - dir * R} Q${to} ${yh} ${to} ${yh + R} V${roof}`;
      };
      left.forEach((index, k) => list.push({ id: slots[index].run.id, d: path(index, k, -1) }));
      right.forEach((index, k) => list.push({ id: slots[index].run.id, d: path(index, k, 1) }));
    } else {
      const gap = 8, r = 10, n = cards.length, x0 = t.left - box.left + 14;
      cards.forEach((card, index) => {
        const c = rect(card), x = x0 + (n - 1 - index) * gap, y = c.top - box.top + Math.min(28, c.height / 2), xe = c.left - box.left + 1;
        list.push({ id: slots[index].run.id, d: `M${x} ${yTop} V${y - r} Q${x} ${y} ${x + r} ${y} H${xe}` });
      });
    }
    setWires({ list, width: el.clientWidth, height: el.scrollHeight, narrow });
  }, [runs]);

  useLayoutEffect(() => {
    draw();
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    const row = el.querySelector('.sr-fan-row');
    row?.addEventListener('scroll', draw, { passive: true });
    document.fonts?.ready.then(draw).catch(() => {});
    return () => { observer.disconnect(); row?.removeEventListener('scroll', draw); };
  }, [draw]);

  // Wide, the wires split left and right of the ticket, so each side needs about half the lanes; narrow, every card has a riser.
  const style = { ['--sr-lanes' as string]: Math.ceil(Math.min(runs.length, 8) / 2) + 1, ['--sr-risers' as string]: runs.length };
  return <div className="sr-fan" ref={root} data-narrow={wires.narrow || undefined} data-few={runs.length <= 3 || undefined} style={style}>
    <svg className="sr-wires" width={wires.width} height={wires.height} viewBox={`0 0 ${wires.width || 1} ${wires.height || 1}`} aria-hidden="true">
      {wires.list.map((wire) => {
        const run = runs.find((item) => item.id === wire.id)!;
        const state = runAt(run, clockMs);
        const on = wire.id === activeId;
        return <g key={wire.id} className="sr-wire" data-on={on || undefined} data-status={state.status} onClick={() => onSelect?.(wire.id)}>
          <path className="sr-wire-case" d={wire.d} />
          <path className="sr-wire-core" d={wire.d} />
          <path className="sr-wire-pulse" d={wire.d} data-run={state.status === 'working' && !still || undefined}
            style={still && state.status === 'working' ? { opacity: 1 } : undefined} />
          <path className="sr-wire-hit" d={wire.d} />
        </g>;
      })}
    </svg>
    <div className="sr-fan-head"><Ticket task={task} /></div>
    <div className="sr-fan-row" role="group" aria-label="Agents on this task">
      {runs.map((run) => {
        const state = runAt(run, clockMs);
        return <div key={run.id} className="sr-fan-slot" data-run-slot>
          <AgentRunCard agent={run.agent} sandboxId={run.sandboxId} status={state.status} elapsedMs={state.elapsedMs} progress={state.progress}
            costUsd={state.status === 'passed' || state.status === 'failed' ? run.costUsd : undefined} lastLine={run.lastLine}
            selected={run.id === activeId} pinned={run.id === pinnedId} still={still} clock={clock} sandbox={sandbox} result={run.result} href={onSelect ? undefined : run.href}
            onSelect={onSelect ? () => onSelect(run.id) : undefined} />
        </div>;
      })}
    </div>
  </div>;
}
