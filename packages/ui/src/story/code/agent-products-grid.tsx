import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StoryAgentMark, type AgentRef } from '../agent';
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
  /** When the run started, in milliseconds on the grid's clock. A live run gives `startedAt` instead. */
  startMs?: number;
  /** When the run ended: on the grid's clock for a recording, as a wall-clock time for a live run. A live run leaves it out until it ends. */
  endMs?: number;
  outcome?: 'done' | 'failed';
  /** A live run's state, from the product's event stream. When given, the card shows it and ignores the clock. */
  status?: ProductRunStatus;
  /** A live run's start as a wall-clock time (Date.now()), for its elapsed time. */
  startedAt?: number;
  /** The agent's own words and actions, each at the moment it arrived: on the grid's clock for a recording, as a
   * wall-clock time (Date.now()) for a live run. */
  lines: { atMs: number; text: string }[];
  /** What the run made: a page drawn in a frame that runs no scripts, or an image. */
  result?: { html?: string; image?: string; title?: string };
  /** The error the run ended with. */
  error?: string;
  bill?: { machineUsd: number; modelUsd?: number; modelNote?: string };
  /** A compact card's one line under its picture, after the label: "1:02 · $0.000887". */
  note?: string;
  href?: string;
}

export type ProductRunStatus = 'starting' | 'working' | 'done' | 'failed';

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
  /** Each card is its picture and one line. While a run works, its page fills in from the top as the run goes; the agent
   * is named once, in `byline`, instead of on every card. A phone keeps two columns. */
  compact?: boolean;
  /** Who ran every card, shown once in the prompt bar of a compact grid. */
  byline?: ReactNode;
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

/** Spinner lines such as "Thinking for 35 s" become one line that counts; the last three distinct actions stay. */
export function latestActions(lines: ProductRun['lines'], at: number, keep = 3) {
  const items: { atMs: number; text: string; thinking?: boolean }[] = [];
  for (const line of lines) {
    if (line.atMs > at) break;
    const thinking = /^(Thinking|Working|Pondering)\b[^\n]{0,20}$/i.test(line.text.trim());
    const prev = items.at(-1);
    if (thinking && prev?.thinking) continue;
    items.push({ atMs: line.atMs, text: line.text, thinking });
  }
  return items.slice(-keep).map((item, i, all) => item.thinking && i === all.length - 1
    ? { ...item, text: `Thinking · ${Math.max(0, Math.round((at - item.atMs) / 1000))} s` }
    : item.thinking ? { ...item, text: 'Thought' } : item);
}

function runState(run: ProductRun, at: number): ProductRunStatus {
  if (run.status) return run.status;
  const start = run.startMs ?? 0;
  if (at < start) return 'starting';
  if (run.endMs === undefined || at < run.endMs) return 'working';
  return run.outcome ?? 'done';
}

/** A compact card: the page it made, filling in from the top while the run works, and one line under it. */
function CompactCard({ run, at, celebrate }: { run: ProductRun; at: number; celebrate: boolean }) {
  const state = runState(run, at);
  const start = run.startMs ?? 0, span = Math.max(1, (run.endMs ?? start + 1) - start);
  const part = state === 'done' || state === 'failed' ? 1 : state === 'starting' ? 0 : Math.min(1, (at - start) / span);
  const title = run.result?.title ?? `${run.agent.name}'s version`;
  return <article className="sc-card" data-compact="" data-state={state} data-celebrate={celebrate || undefined} aria-label={`${run.label ?? title}: ${state}`}>
    <div className="sc-card-stage">
      {run.result ? <div className="sc-fill" style={{ ['--sc-fill' as string]: part }} data-done={part >= 1 || undefined}>
        <Preview result={run.result} title={title} />
      </div> : <ol className="sc-trace" data-code-scheme="dark"><li className="sc-trace-wait">{run.error ?? 'Working'}</li></ol>}
      {celebrate && state === 'done' && <span className="sc-burst" aria-hidden="true">
        {PIECES.map((piece, i) => <i key={i} data-tone={piece.tone} data-wide={piece.wide || undefined}
          style={{ ['--dx' as string]: `${piece.dx}px`, ['--dy' as string]: `${piece.dy}px`, ['--turn' as string]: `${piece.turn}deg` }} />)}
      </span>}
    </div>
    <div className="sc-card-bar" aria-hidden="true"><i style={{ transform: `scaleX(${part})` }} /></div>
    <p className="sc-card-note"><b>{run.label ?? title}</b>{run.note && <span>{run.note}</span>}</p>
  </article>;
}

function RunCard({ run, at, now, celebrate, shared, onSelect }: { run: ProductRun; at: number; now: number; celebrate: boolean; shared?: string; onSelect?: (id: string) => void }) {
  const state = runState(run, at);
  const live = !!run.status;
  const start = run.startMs ?? 0;
  const elapsed = live ? Math.max(0, (run.endMs ?? now) - (run.startedAt ?? now))
    : Math.max(0, Math.min(at, run.endMs ?? at) - start);
  const said = latestActions(run.lines, live ? now : at);
  const finished = state === 'done' || state === 'failed';
  const span = run.endMs === undefined ? 0 : run.endMs - start;
  const part = finished ? 1 : live || !span ? undefined : elapsed / Math.max(1, span);
  const title = run.result?.title ?? `${run.agent.name}'s version`;
  const body = <>
    <header className="sc-card-head">
      <span className="sc-mark sc-mark-lg"><StoryAgentMark agent={run.agent} /></span>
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
            : said.length ? said.map((line) => <li key={line.atMs} data-thinking={line.thinking || undefined}>{line.text}</li>)
              : <li className="sc-trace-wait">{state === 'starting' ? 'Waiting for a sandbox' : 'Thinking'}</li>}
        </ol>}
      {celebrate && state === 'done' && <span className="sc-burst" aria-hidden="true">
        {PIECES.map((piece, i) => <i key={i} data-tone={piece.tone} data-wide={piece.wide || undefined}
          style={{ ['--dx' as string]: `${piece.dx}px`, ['--dy' as string]: `${piece.dy}px`, ['--turn' as string]: `${piece.turn}deg` }} />)}
      </span>}
    </div>
    <div className="sc-card-bar" aria-hidden="true" data-indeterminate={part === undefined || undefined}>
      <i style={part === undefined ? undefined : { transform: `scaleX(${part})` }} />
    </div>
    {run.bill && finished && <footer className="sc-bill">
      <span>Sandbox <b>{dollars(run.bill.machineUsd)}</b></span>
      <span>Model {run.bill.modelUsd !== undefined && run.bill.modelUsd > 0 ? <b>{dollars(run.bill.modelUsd)}</b> : <em>{run.bill.modelNote ?? <b>$0</b>}</em>}</span>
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
export function AgentProductsGrid({ prompt, runs, clockMs, holdMs = 6000, speed = 1, onSelect, celebrate = true, compact = false, byline, className }: AgentProductsGridProps) {
  useStyleSheet('tangle-story-code', STORY_CODE_CSS);
  const root = useRef<HTMLElement>(null);
  const live = runs.some((run) => run.status);
  const end = useMemo(() => Math.max(0, ...runs.map((run) => run.endMs ?? 0)), [runs]);
  const { ms, reduced } = useStoryClock(root, { loopMs: live ? 0 : end / speed + holdMs, finishedMs: end / speed, clockMs });
  const at = live ? ms : Math.min(end, ms * speed);
  const now = live ? Date.now() : 0;
  const states = runs.map((run) => runState(run, at));
  const built = states.filter((state) => state === 'done').length, failed = states.filter((state) => state === 'failed').length;
  const columns = runs.length <= 1 ? 1 : runs.length <= 4 ? 2 : 3;
  return <section ref={root} className={['sc-products', className].filter(Boolean).join(' ')} data-compact={compact || undefined} aria-label="Runs from one prompt">
    {prompt && <div className="sc-ask">
      <span className="sc-ask-label">Prompt</span>
      <p className="sc-ask-text">{prompt}</p>
      {compact ? byline && <span className="sc-ask-count">{byline}</span>
        : <span className="sc-ask-count">{failed ? <><b>{built}</b> built · <b>{failed}</b> failed</> : <><b>{built}</b> of {runs.length} built</>}</span>}
    </div>}
    <div className="sc-grid" style={{ ['--sc-cols' as string]: columns }}>
      {runs.map((run) => compact ? <CompactCard key={run.id} run={run} at={at} celebrate={celebrate && !reduced} />
        : <RunCard key={run.id} run={run} at={at} now={now} celebrate={celebrate && !reduced} shared={prompt} onSelect={onSelect} />)}
    </div>
  </section>;
}
