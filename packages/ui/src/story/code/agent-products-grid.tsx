import { useEffect, useMemo, useRef, useState } from 'react';
import type { AgentRef } from '../agent';
import { STORY_CODE_CSS } from './styles';
import { dollars, runClock, useStoryClock, useStyleSheet } from './story-clock';

/** One sandbox's run toward a result: what the agent said as it worked, what it made and what it cost. */
export interface ProductRun {
  id: string;
  agent: AgentRef;
  /** Who the run is for, such as a customer's name. */
  label?: string;
  /** The prompt this run started from, when it differs from the grid's shared prompt. */
  prompt?: string;
  sandboxId?: string;
  startMs: number;
  endMs: number;
  outcome: 'done' | 'failed';
  /** The agent's own words and actions, each at the moment it arrived. */
  lines: { atMs: number; text: string }[];
  /** What the run made: a page drawn in a frame that runs no scripts, or an image. */
  result?: { html?: string; image?: string; title?: string };
  /** The error the run ended with. */
  error?: string;
  bill?: { machineUsd: number; modelUsd?: number; modelNote?: string };
  href?: string;
}

export interface AgentProductsGridProps {
  /** The one prompt every run started from, shown in full. */
  prompt?: string;
  runs: ProductRun[];
  /** A shared clock in milliseconds; without it the grid keeps its own, which runs only while the grid is in view. */
  clockMs?: number;
  /** How long the finished grid rests before it plays again. */
  holdMs?: number;
  /** Milliseconds of run time per millisecond of clock time. */
  speed?: number;
  onSelect?: (id: string) => void;
  /** Turns off the bursts when a run finishes. Reduced motion turns them off too. */
  celebrate?: boolean;
  className?: string;
}

const PAGE_WIDTH = 1280, PAGE_HEIGHT = 800;
// Deterministic confetti: an angle, a distance, a size and one of the brand colours for each piece.
const PIECES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.21, reach = 70 + ((i * 37) % 90);
  return { dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach - 30, turn: (i * 47) % 360, tone: i % 4, wide: i % 2 === 0 };
});

function Preview({ result, title }: { result: NonNullable<ProductRun['result']>; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setScale(el.clientWidth / PAGE_WIDTH || 0.25));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  if (result.image) return <div className="sc-preview" ref={box}><img src={result.image} alt={title} /></div>;
  return <div className="sc-preview" ref={box}>
    <iframe title={title} srcDoc={result.html} sandbox="" loading="lazy" tabIndex={-1}
      style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT, transform: `scale(${scale})` }} />
  </div>;
}

function RunCard({ run, at, celebrate, shared, onSelect }: { run: ProductRun; at: number; celebrate: boolean; shared?: string; onSelect?: (id: string) => void }) {
  const state = at < run.startMs ? 'starting' : at < run.endMs ? 'working' : run.outcome;
  const elapsed = Math.max(0, Math.min(at, run.endMs) - run.startMs);
  const said = run.lines.filter((line) => line.atMs <= at).slice(-3);
  const finished = state === 'done' || state === 'failed';
  const title = run.result?.title ?? `${run.agent.name}'s version`;
  const body = <>
    <header className="sc-card-head">
      <span className="sc-mark sc-mark-lg"><img src={run.agent.logo} alt="" /></span>
      <span className="sc-card-who">
        <b>{run.label ?? run.agent.name}</b>
        <small>{run.label ? run.agent.name : run.agent.model?.name ?? run.sandboxId}</small>
      </span>
      <span className="sc-card-state" data-state={state}>
        <i aria-hidden="true" />{state === 'starting' ? 'Starting' : state === 'working' ? 'Working' : state === 'done' ? 'Done' : 'Failed'}
        <span className="sc-card-time">{runClock(elapsed)}</span>
      </span>
    </header>
    {run.prompt && run.prompt !== shared && <p className="sc-card-prompt">{run.prompt}</p>}
    <div className="sc-card-stage">
      {state === 'done' && run.result ? <Preview result={run.result} title={title} />
        : <ol className="sc-trace" data-code-scheme="dark" aria-live="off">
          {state === 'failed' && run.error ? <li className="sc-trace-error">{run.error}</li>
            : said.length ? said.map((line, i) => <li key={`${line.atMs}-${i}`}>{line.text}</li>)
              : <li className="sc-trace-wait">{state === 'starting' ? 'Waiting for a sandbox' : 'Thinking'}</li>}
        </ol>}
      {celebrate && state === 'done' && <span className="sc-burst" aria-hidden="true">
        {PIECES.map((piece, i) => <i key={i} data-tone={piece.tone} data-wide={piece.wide || undefined}
          style={{ ['--dx' as string]: `${piece.dx}px`, ['--dy' as string]: `${piece.dy}px`, ['--turn' as string]: `${piece.turn}deg` }} />)}
      </span>}
    </div>
    <div className="sc-card-bar" aria-hidden="true"><i style={{ transform: `scaleX(${finished ? 1 : elapsed / Math.max(1, run.endMs - run.startMs)})` }} /></div>
    {run.bill && <footer className="sc-bill">
      <span>Sandbox <b>{finished ? dollars(run.bill.machineUsd) : '…'}</b></span>
      <span>Model {run.bill.modelUsd !== undefined && run.bill.modelUsd > 0 ? <b>{finished ? dollars(run.bill.modelUsd) : '…'}</b> : <em>{run.bill.modelNote ?? <b>$0</b>}</em>}</span>
    </footer>}
  </>;
  const props = { className: 'sc-card', 'data-state': state, 'data-celebrate': celebrate || undefined };
  if (run.href) return <a {...props} href={run.href}>{body}</a>;
  if (onSelect) return <button {...props} type="button" onClick={() => onSelect(run.id)}>{body}</button>;
  return <article {...props} aria-label={`${run.label ?? run.agent.name}: ${state}`}>{body}</article>;
}

/**
 * Many sandboxes, each building from a prompt at once: the agent's mark, its latest words, a bar for its run, and what
 * it made the moment it finishes, with a burst of confetti. Built for a fleet of customers or many versions of one idea.
 */
export function AgentProductsGrid({ prompt, runs, clockMs, holdMs = 6000, speed = 1, onSelect, celebrate = true, className }: AgentProductsGridProps) {
  useStyleSheet('tangle-story-code', STORY_CODE_CSS);
  const root = useRef<HTMLElement>(null);
  const end = useMemo(() => Math.max(0, ...runs.map((run) => run.endMs)), [runs]);
  const { ms, reduced } = useStoryClock(root, { loopMs: end / speed + holdMs, finishedMs: end / speed, clockMs });
  const at = Math.min(end, ms * speed);
  const done = runs.filter((run) => at >= run.endMs && run.outcome === 'done').length;
  const columns = runs.length <= 1 ? 1 : runs.length <= 4 ? 2 : 3;
  return <section ref={root} className={['sc-products', className].filter(Boolean).join(' ')} aria-label="Runs from one prompt">
    {prompt && <div className="sc-ask">
      <span className="sc-ask-label">Prompt</span>
      <p className="sc-ask-text">{prompt}</p>
      <span className="sc-ask-count"><b>{done}</b> of {runs.length} finished</span>
    </div>}
    <div className="sc-grid" style={{ ['--sc-cols' as string]: columns }}>
      {runs.map((run) => <RunCard key={run.id} run={run} at={at} celebrate={celebrate && !reduced} shared={prompt} onSelect={onSelect} />)}
    </div>
  </section>;
}
