import { useMemo, type ReactNode } from 'react';
import { down, LogoTile, useLoop, type NamedLogo } from './loop';

export interface CapCharge {
  /** When the charge posted, in ms from the start of the run. */
  atMs: number;
  kind: 'model' | 'machine';
  usd: number;
  /** Who ran up the charge, drawn by its mark beside the charge. */
  mark?: NamedLogo;
  /** The `id` of the machine a machine charge belongs to, so its line shows what it cost. */
  machineId?: string;
}

export interface CapCall {
  startMs: number;
  /** When the call finished, or when it was refused. */
  endMs: number;
  /** false: refused at the cap before it ran, so it cost nothing. */
  charged: boolean;
  /** Money held against the cap while the call runs. */
  holdUsd?: number;
}

export interface CapMachine {
  /** Names the machine for its charges (`CapCharge.machineId`). */
  id?: string;
  /** When the machine started, in ms from the start of the run. Defaults to 0. */
  startMs?: number;
  /** When the machine stopped. Omit while it is still running. */
  stopMs?: number;
  /** What stopped it. Only 'cap' is drawn as stopped at the cap. */
  stoppedBy?: 'cap' | 'done' | 'user';
  /** The agent working in this machine, drawn by its mark. */
  mark?: NamedLogo;
  /** A small view of the machine's terminal: a live terminal, or a function of ms since this machine started for a recording. */
  terminal?: ReactNode | ((sinceStartMs: number) => ReactNode);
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
  /** The bill alone: the call grid, the total in cents, what each kind cost and what was charged past the cap. No machine
   * lanes, no list of the last charges and no legend. */
  plain?: boolean;
  className?: string;
}

const PLAY_MS = 11600;
const HOLD_MS = 5000;
const exact = (n: number) => `$${down(Math.max(0, n), 6).toFixed(6)}`;
const cents = (n: number) => `$${down(Math.max(0, n), 2).toFixed(2)}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const span = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };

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

export interface MachineGroup { machine: CapMachine; count: number }

/** Machines with the same start, stop, cause and agent are one line with a count; machines that differ get a line each. */
export function machineGroups(machines: CapMachine[]): MachineGroup[] {
  const groups = new Map<string, MachineGroup>();
  machines.forEach((m, k) => {
    const key = m.terminal ? `own-${k}` : `${m.startMs ?? 0}|${m.stopMs ?? ''}|${m.stoppedBy ?? ''}|${m.mark?.name ?? ''}`;
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { machine: m, count: 1 });
  });
  return [...groups.values()];
}

export interface ChargeRow { kind: CapCharge['kind']; count: number; usd: number; atMs: number; mark?: NamedLogo }

/** Back-to-back charges of the same kind for the same agent become one row with a count. */
export function chargeRows(charges: CapCharge[]): ChargeRow[] {
  const rows: ChargeRow[] = [];
  for (const c of charges) {
    const last = rows[rows.length - 1];
    if (last && last.kind === c.kind && last.mark?.name === c.mark?.name) { last.count++; last.usd += c.usd; last.atMs = c.atMs; }
    else rows.push({ kind: c.kind, count: 1, usd: c.usd, atMs: c.atMs, mark: c.mark });
  }
  return rows;
}

export function CapBill({ capUsd, charges, calls = [], model, machines = [], spend, clockMs, plain = false, className }: CapBillProps) {
  const money = plain ? cents : exact;
  const sorted = useMemo(() => [...charges].sort((a, b) => a.atMs - b.atMs), [charges]);
  const groups = useMemo(() => machineGroups(machines), [machines]);
  const endMs = useMemo(
    () => Math.max(0, ...sorted.map((c) => c.atMs), ...calls.map((c) => c.endMs), ...machines.map((m) => m.stopMs ?? 0)),
    [sorted, calls, machines],
  );
  const anchors = useMemo(
    () => capAnchors([...sorted.map((c) => c.atMs), ...calls.map((c) => c.endMs), ...machines.flatMap((m) => [m.startMs ?? 0, m.stopMs ?? 0])], endMs),
    [sorted, calls, machines, endMs],
  );
  const live = spend != null && clockMs == null;
  const { ref, progress, done, focusProps } = useLoop<HTMLElement>(PLAY_MS, HOLD_MS, live ? 0 : clockMs);
  const t = live ? Infinity : clockMs != null ? clockMs : done ? endMs : runAt(anchors, progress);
  const finished = live ? machines.every((m) => m.stopMs != null) : t >= endMs;

  let modelUsd = 0, machineUsd = 0;
  const posted: CapCharge[] = [];
  for (const c of sorted) { if (c.atMs > t) break; posted.push(c); if (c.kind === 'model') modelUsd += c.usd; else machineUsd += c.usd; }
  const summed = modelUsd + machineUsd;
  const billed = live ? spend!.spentUsd : summed;
  const holds = calls.some((c) => c.holdUsd != null);
  const held = live ? spend!.heldUsd ?? 0 : calls.reduce((sum, c) => sum + (c.charged && c.startMs <= t && t < c.endMs ? c.holdUsd ?? 0 : 0), 0);
  const past = Math.max(0, billed - capUsd);
  const ended = calls.filter((c) => c.endMs <= t);
  const nCharged = ended.filter((c) => c.charged).length, nRefused = ended.length - nCharged;
  const totalRefused = calls.filter((c) => !c.charged).length;
  const fill = Math.min(1, billed / capUsd), heldFill = Math.min(1 - fill, held / capUsd);
  const share = summed > 0 ? modelUsd / summed : 1;
  const stoppedNow = machines.filter((m) => m.stopMs != null && m.stopMs <= t);
  const byCap = machines.length > 0 && machines.every((m) => m.stoppedBy === 'cap');
  const stopWord = byCap ? 'stopped at the cap' : 'stopped';
  const showStop = finished && machines.length > 0 && stoppedNow.length === machines.length;
  const tail = chargeRows(posted).slice(showStop ? -3 : -4).reverse();
  const capText = `$${capUsd < 1 ? capUsd.toFixed(2) : down(capUsd, 2).toFixed(2)}`;
  const runUsd = live ? billed : sorted.reduce((sum, c) => sum + c.usd, 0);
  const allStopped = machines.length > 0 && machines.every((m) => m.stopMs != null);
  const summary = [
    `A ${capText} spending cap. Billed ${money(runUsd)}`,
    calls.length ? `${plural(calls.length - totalRefused, 'model call', 'model calls')} charged and ${totalRefused} refused because ${totalRefused === 1 ? 'it' : 'they'} would pass the cap` : '',
    machines.length ? `${plural(machines.length, 'machine', 'machines')} ${allStopped ? stopWord : 'running'}` : '',
  ].filter(Boolean).join('; ') + `. Charged past the cap ${money(live ? past : Math.max(0, runUsd - capUsd))}.`;
  const machineState = showStop ? stopWord : stoppedNow.length ? `${stoppedNow.length} stopped` : machines.some((m) => (m.startMs ?? 0) <= t) ? 'running' : 'starting';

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
          {machines.length > 0 && !plain && (
            <section>
              <div className="tg-cb-group">
                <span>{machines.length === 1 ? 'Machine' : groups.length === 1 ? 'Machines' : `${machines.length} machines`}</span>
                <span className="tg-cb-count">{machineState}</span>
              </div>
              <div className="tg-cb-machines">
                {groups.map(({ machine: m, count }, k) => {
                  const start = m.startMs ?? 0, stop = m.stopMs ?? endMs;
                  const from = endMs > 0 ? start / endMs : 0;
                  const runFrac = live ? 1 - from : endMs > 0 ? Math.max(0, Math.min(t, stop) - start) / endMs : 1;
                  const since = Math.max(0, Math.min(live ? Infinity : t, stop) - start);
                  const ownUsd = groups.length === 1 ? machineUsd
                    : m.id ? posted.reduce((sum, c) => sum + (c.kind === 'machine' && c.machineId === m.id ? c.usd : 0), 0) : 0;
                  const name = count > 1 ? `${count} machines` : m.mark?.name ?? 'Machine';
                  const thumb = typeof m.terminal === 'function' ? m.terminal(live ? Infinity : since) : m.terminal;
                  return (
                    <div key={k} className="tg-cb-lane" data-off={m.stopMs != null && t >= m.stopMs ? '' : undefined}
                      data-idle={!live && t < start ? '' : undefined} data-thumb={thumb ? '' : undefined}>
                      <span className="tg-cb-who">
                        {m.mark ? <LogoTile mark={m.mark} /> : <span className="tg-mark tg-cb-box"><svg viewBox="0 0 26 20"><rect x="1" y="1" width="24" height="14" rx="2.5" /><path d="M8 19h10M13 15v4" /></svg></span>}
                        {count > 1 && <em>×{count}</em>}
                      </span>
                      <span className="tg-cb-lane-body">
                        <span className="tg-cb-lane-head">
                          <span>{name}</span>
                          <b>{since > 0 && groups.length > 1 ? span(since) : ''}{ownUsd > 0 ? `${since > 0 && groups.length > 1 ? ' · ' : ''}${money(ownUsd)}` : ''}</b>
                        </span>
                        <span className="tg-cb-run"><i style={{ left: `${from * 100}%`, width: `${runFrac * 100}%` }} /></span>
                      </span>
                      {thumb && <span className="tg-cb-thumb">{thumb}</span>}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {!plain && <div className="tg-cb-legend">
            {calls.length > 0 && <span><i className="tg-cb-k-ok" />Charged</span>}
            {(holds || live) && <span><i className="tg-cb-k-held" />Held for calls still running</span>}
            {totalRefused > 0 && <span><i className="tg-cb-k-no" />Refused: would pass the cap</span>}
            {machines.length > 0 && <span><i className="tg-cb-k-run" />{live ? 'Machine running now' : 'Machine running'}</span>}
          </div>}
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
                <div><i className="tg-cb-k-held" />Held for calls still running<b>{money(held)}</b></div>
              </>
            ) : (
              <>
                {calls.length > 0 || modelUsd > 0 ? <div><i className="tg-cb-k-ok" />Model calls<b>{money(modelUsd)}</b></div> : null}
                <div><i className="tg-cb-k-run" />Machine time<b>{money(machineUsd)}</b></div>
              </>
            )}
          </div>
          {!live && !plain && (
            <ol className="tg-cb-tail">
              {showStop && (
                <li data-stop="">
                  <i className="tg-cb-k-stop" />
                  <span>{plural(machines.length, 'machine', 'machines')} {stopWord}</span>
                </li>
              )}
              {tail.map((c) => (
                <li key={`${c.atMs}-${c.kind}-${c.count}`}>
                  {c.mark ? <LogoTile mark={c.mark} size="sm" /> : <i className={c.kind === 'model' ? 'tg-cb-k-ok' : 'tg-cb-k-run'} />}
                  <span>{c.kind === 'model' ? 'Model call' : 'Machine time'}{c.count > 1 ? ` ×${c.count}` : ''}</span>
                  <b>{money(c.usd)}</b>
                </li>
              ))}
              {Array.from({ length: Math.max(0, 4 - tail.length - (showStop ? 1 : 0)) }, (_, k) => <li key={`empty-${k}`} data-empty="" />)}
            </ol>
          )}
          <div className="tg-cb-past"><span>Charged past the cap</span><b>{money(live ? past : Math.max(0, runUsd - capUsd))}</b></div>
        </div>
      </div>
    </figure>
  );
}
