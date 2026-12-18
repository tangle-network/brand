import { useMemo } from 'react';
import { down, LogoTile, useLoop, type NamedLogo } from './loop';

export interface CapCharge {
  /** When the charge posted, in ms from the start of the run. */
  atMs: number;
  kind: 'model' | 'machine';
  usd: number;
  /** Who ran up the charge, drawn by its mark in the list of charges. */
  mark?: NamedLogo;
}

export interface CapCall {
  startMs: number;
  /** When the call finished, or when it was refused. */
  endMs: number;
  /** false: refused at the cap before it ran, so it cost nothing. */
  charged: boolean;
}

export interface CapMachine {
  /** When the machine stopped. Omit while it is still running. */
  stopMs?: number;
  /** The agent working in this machine, drawn by its mark. */
  mark?: NamedLogo;
}

export interface CapBillProps {
  /** The spending cap on the key or sandbox, in US dollars. */
  capUsd: number;
  /** Every charge, in any order. */
  charges: CapCharge[];
  /** Each model call, charged or refused. */
  calls?: CapCall[];
  /** The model the calls went to. */
  model?: NamedLogo;
  machines?: CapMachine[];
  /** Live numbers from the spend cap (for example `box.getSpendCap()`); they take the place of the summed charges. */
  spend?: { spentUsd: number; heldUsd?: number };
  /** Shared clock in run ms; without it the component replays the run by itself when in view. */
  clockMs?: number;
  className?: string;
}

const PLAY_MS = 11600;
const HOLD_MS = 5000;
const money = (n: number) => `$${down(Math.max(0, n), 6).toFixed(6)}`;

/**
 * Maps play time to run time so that each event gets about the same screen time: the busy seconds play slowly and the quiet
 * minutes play fast. Returns anchors [play fraction, run ms].
 */
export function capAnchors(times: number[], endMs: number): [number, number][] {
  const sorted = [...new Set(times.filter((t) => t >= 0 && t <= endMs))].sort((a, b) => a - b);
  if (endMs <= 0) return [[0, 0], [1, 0]];
  const n = sorted.length + 1;
  const anchors: [number, number][] = [[0, 0]];
  sorted.forEach((t, k) => anchors.push([0.6 * ((k + 1) / n) + 0.4 * (t / endMs), t]));
  anchors.push([1, endMs]);
  return anchors;
}
const runAt = (anchors: [number, number][], p: number) => {
  for (let i = 1; i < anchors.length; i++) {
    const [a, x] = anchors[i - 1], [b, y] = anchors[i];
    if (p <= b) return x + (y - x) * ((p - a) / (b - a || 1));
  }
  return anchors[anchors.length - 1][1];
};

const allStoppedAt = (machines: CapMachine[], t: number) => machines.length > 0 && machines.every((m) => m.stopMs != null && m.stopMs <= t);

export function CapBill({ capUsd, charges, calls = [], model, machines = [], spend, clockMs, className }: CapBillProps) {
  const sorted = useMemo(() => [...charges].sort((a, b) => a.atMs - b.atMs), [charges]);
  const endMs = useMemo(
    () => Math.max(0, ...sorted.map((c) => c.atMs), ...calls.map((c) => c.endMs), ...machines.map((m) => m.stopMs ?? 0)),
    [sorted, calls, machines],
  );
  const anchors = useMemo(() => capAnchors([...sorted.map((c) => c.atMs), ...calls.map((c) => c.endMs)], endMs), [sorted, calls, endMs]);
  const live = spend != null && clockMs == null;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const { ref, progress, done, focusProps } = useLoop<HTMLElement>(PLAY_MS, HOLD_MS, live ? 0 : clockMs);
  const t = live ? Infinity : clockMs != null ? clockMs : done ? endMs : runAt(anchors, progress);
  const finished = live ? machines.every((m) => m.stopMs != null) : t >= endMs;

  let modelUsd = 0, machineUsd = 0;
  const posted: CapCharge[] = [];
  for (const c of sorted) { if (c.atMs > t) break; posted.push(c); if (c.kind === 'model') modelUsd += c.usd; else machineUsd += c.usd; }
  const summed = modelUsd + machineUsd;
  const billed = live ? spend!.spentUsd : summed;
  const held = live ? spend!.heldUsd ?? 0 : 0;
  const past = Math.max(0, billed - capUsd);
  const ended = calls.filter((c) => c.endMs <= t);
  const nCharged = ended.filter((c) => c.charged).length, nRefused = ended.length - nCharged;
  const totalRefused = calls.filter((c) => !c.charged).length;
  const fill = Math.min(1, billed / capUsd), heldFill = Math.min(1 - fill, held / capUsd);
  const share = summed > 0 ? modelUsd / summed : 1;
  const showStop = finished && allStoppedAt(machines, t);
  const tail = posted.slice(showStop ? -3 : -4).reverse();
  const stopped = machines.filter((m) => m.stopMs != null && m.stopMs <= t).length;
  const capText = `$${capUsd < 1 ? capUsd.toFixed(2) : down(capUsd, 2).toFixed(2)}`;
  const runUsd = live ? billed : sorted.reduce((sum, c) => sum + c.usd, 0);
  const pastUsd = live ? past : Math.max(0, summed - capUsd);
  const allStopped = machines.length > 0 && machines.every((m) => m.stopMs != null);
  const summary = [
    `A ${capText} spending cap. Billed ${money(runUsd)}`,
    calls.length ? `${plural(calls.length - totalRefused, 'model call', 'model calls')} charged and ${totalRefused} refused at the cap` : '',
    machines.length ? `${plural(machines.length, 'machine', 'machines')}${allStopped ? ' stopped at the cap' : ' running'}` : '',
  ].filter(Boolean).join('; ') + `. Charged past the cap ${money(live ? past : Math.max(0, runUsd - capUsd))}.`;
  const machineState = stopped === machines.length && finished ? 'stopped at the cap' : stopped ? `${stopped} stopped` : 'running';

  return (
    <figure ref={ref} className={`tg-money tg-cb${className ? ` ${className}` : ''}`} data-done={finished || live ? '' : undefined}
      tabIndex={0} aria-label={summary} {...focusProps}>
      <div className="tg-cb-body" data-calls={calls.length ? '' : undefined} aria-hidden="true">
        <div className="tg-cb-side">
          {calls.length > 0 && (
            <section>
              <div className="tg-cb-group">
                <span>Model calls{model && <span className="tg-cb-model"><LogoTile mark={model} size="sm" />{model.name}</span>}</span>
                <span className="tg-cb-count"><b>{nCharged}</b> charged · <b>{nRefused}</b> refused</span>
              </div>
              <div className="tg-cb-calls" data-few={calls.length <= 12 ? '' : undefined}>
                {calls.map((c, k) => (
                  <i key={k} data-state={t < c.startMs ? 'idle' : t < c.endMs ? 'fly' : c.charged ? 'ok' : 'no'} />
                ))}
              </div>
            </section>
          )}
          {machines.length > 0 && (
            <section>
              <div className="tg-cb-group">
                <span>{machines.length === 1 ? 'Machine' : `${machines.length} machines`}</span>
                <span className="tg-cb-count">{machineState}</span>
              </div>
              <div className="tg-cb-machines">
                {machines.map((m, k) => {
                  const stop = m.stopMs ?? endMs;
                  const runFrac = endMs > 0 ? Math.min(t, stop) / endMs : 1;
                  return (
                    <div key={k} className="tg-cb-lane" data-off={m.stopMs != null && t >= m.stopMs ? '' : undefined}>
                      {m.mark ? <LogoTile mark={m.mark} size="sm" /> : <span className="tg-cb-n">{k + 1}</span>}
                      <span className="tg-cb-run"><i style={{ transform: `scaleX(${live ? 1 : runFrac})` }} /></span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          <div className="tg-cb-legend">
            {calls.length > 0 && <span><i className="tg-cb-k-ok" />Charged</span>}
            {totalRefused > 0 && <span><i className="tg-cb-k-no" />Refused at the cap</span>}
            {machines.length > 0 && <span><i className="tg-cb-k-run" />Machine running</span>}
          </div>
        </div>

        <div className="tg-cb-main">
          <div className="tg-cb-billed">Billed</div>
          <div className="tg-cb-total">{money(billed)}</div>
          <div className="tg-cb-meter">
            <span className="tg-cb-fill" style={{ transform: `scaleX(${fill})` }}>
              <i className="tg-cb-fm" style={{ width: `${share * 100}%` }} /><i className="tg-cb-fc" />
            </span>
            {heldFill > 0 && <span className="tg-cb-held" style={{ left: `${fill * 100}%`, width: `${heldFill * 100}%` }} />}
            <span className="tg-cb-wall"><b>cap {capText}</b></span>
          </div>
          <div className="tg-cb-rows">
            {live ? (
              <>
                <div><i className="tg-cb-k-ok" />Spent<b>{money(billed)}</b></div>
                <div><i className="tg-cb-k-held" />Held for calls in flight<b>{money(held)}</b></div>
              </>
            ) : (
              <>
                <div><i className="tg-cb-k-ok" />Model calls<b>{money(modelUsd)}</b></div>
                <div><i className="tg-cb-k-run" />Machines<b>{money(machineUsd)}</b></div>
              </>
            )}
          </div>
          {!live && (
            <ol className="tg-cb-tail">
              {showStop && (
                <li data-stop="">
                  <i className="tg-cb-k-stop" />
                  <span>{plural(machines.length, 'machine', 'machines')} stopped at the cap</span>
                  <b>cap</b>
                </li>
              )}
              {tail.map((c, k) => (
                <li key={`${c.atMs}-${k}`}>
                  {c.mark ? <LogoTile mark={c.mark} size="sm" /> : <i className={c.kind === 'model' ? 'tg-cb-k-ok' : 'tg-cb-k-run'} />}
                  <span>{c.mark ? c.mark.name : c.kind === 'model' ? 'Model call' : 'Machine'}</span>
                  <b>{money(c.usd)}</b>
                </li>
              ))}
              {Array.from({ length: Math.max(0, 4 - tail.length - (showStop ? 1 : 0)) }, (_, k) => <li key={`empty-${k}`} data-empty="" />)}
            </ol>
          )}
          <div className="tg-cb-past"><span>Charged past the cap</span><b>{money(pastUsd)}</b></div>
        </div>
      </div>
    </figure>
  );
}
