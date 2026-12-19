import { useMemo, type CSSProperties } from 'react';
import { developing, down, LogoTile, useLoop, type NamedLogo } from './loop';

export interface PriceRow extends NamedLogo {
  /** Price of this machine for one hour, in US dollars. */
  hourlyUsd: number;
  /** Our own row. Drawn first and in the brand colour. */
  ours?: boolean;
}

export interface PriceDayProps {
  /** The one machine every row prices. */
  machine: { cpu: number; memoryGb: number };
  rows: PriceRow[];
  /** How long the machine runs. Defaults to a day. */
  hours?: number;
  /** The one line that says what is being compared. */
  caption?: string;
  /** Keep only the cheapest this many rows besides ours. */
  max?: number;
  /** Leave off every row that charges less than our cheapest row. Off by default, so every row passed in is drawn. */
  onlyPricier?: boolean;
  /** Shared page clock in ms; without it the component plays by itself when in view. */
  clockMs?: number;
  className?: string;
}

// The day sweeps in about two seconds, easing out, so a reader who looks for three seconds sees every bar at its total.
const PLAY_MS = 2200;
const HOLD_MS = 12000;
const easeOut = (p: number) => 1 - (1 - p) ** 3;

/** The rows the component draws: ours first, then everyone else from cheapest to dearest. */
export function priceDayRows(rows: PriceRow[], { max, onlyPricier = false }: { max?: number; onlyPricier?: boolean } = {}): PriceRow[] {
  const ours = rows.filter((row) => row.ours).sort((a, b) => a.hourlyUsd - b.hourlyUsd);
  const floor = onlyPricier && ours.length ? ours[0].hourlyUsd : -Infinity;
  const others = rows.filter((row) => !row.ours).sort((a, b) => a.hourlyUsd - b.hourlyUsd);
  const pricier = others.filter((row) => row.hourlyUsd >= floor);
  if (pricier.length < others.length && developing()) {
    console.warn(`[PriceDay] onlyPricier left off ${others.filter((row) => row.hourlyUsd < floor).map((row) => row.name).join(', ')}`);
  }
  return [...ours, ...(max != null ? pricier.slice(0, Math.max(0, max)) : pricier)];
}

const dollars = (n: number) => `$${down(n, 2).toFixed(2)}`;
/** An hourly price to four places, rounded down, with trailing zeros trimmed to two. */
export const hourly = (n: number) => `$${down(n, 4).toFixed(4).replace(/(\.\d\d\d?)0+$/, '$1').replace(/(\.\d\d)0$/, '$1')}`;

export function PriceDay({ machine, rows, hours = 24, caption = 'Same CPU and RAM. This is the price across these providers.', max, onlyPricier, clockMs, className }: PriceDayProps) {
  const shown = useMemo(() => priceDayRows(rows, { max, onlyPricier }), [rows, max, onlyPricier]);
  const { ref, progress, done, focusProps } = useLoop<HTMLElement>(PLAY_MS, HOLD_MS, clockMs);
  const h = easeOut(progress) * hours;
  const scale = Math.max(...shown.map((row) => row.hourlyUsd * hours), 1e-9);
  const spec = `${machine.cpu} vCPU · ${machine.memoryGb} GB`;
  const hero = shown.find((row) => row.ours);
  const summary = `${caption} One machine with ${machine.cpu} vCPU and ${machine.memoryGb} GB of memory, running ${hours} hours. `
    + shown.map((row) => `${row.name}: ${dollars(row.hourlyUsd * hours)}`).join('; ') + '.';
  const marks = hours % 6 === 0 && hours >= 12 ? [0, 0.25, 0.5, 0.75, 1] : [0, 1];
  return (
    <figure ref={ref} className={`tg-money tg-pd${className ? ` ${className}` : ''}`} data-done={done || progress >= 1 ? '' : undefined}
      tabIndex={0} aria-label={summary} {...focusProps}>
      <figcaption className="tg-pd-head">
        <span className="tg-pd-say">
          <span className="tg-pd-machine">
            <svg viewBox="0 0 26 20" aria-hidden="true"><rect x="1" y="1" width="24" height="14" rx="2.5" /><path d="M8 19h10M13 15v4" /></svg>
            {spec}
          </span>
          <span className="tg-pd-caption">{caption}</span>
        </span>
        {hero && (
          <span className="tg-pd-hero" aria-hidden="true">
            <LogoTile mark={hero} />
            <b>{dollars(hero.hourlyUsd * h)}</b>
          </span>
        )}
      </figcaption>

      <div className="tg-pd-day" aria-hidden="true" style={{ '--tg-pd-hours': hours } as CSSProperties}>
        <div className="tg-pd-hours">
          {Array.from({ length: hours }, (_, k) => (
            <i key={k} style={{ '--f': Math.max(0, Math.min(1, h - k)) } as CSSProperties} />
          ))}
        </div>
        <div className="tg-pd-ticks">
          {marks.map((m) => <span key={m} style={{ left: `${m * 100}%` }}>{m === 1 ? `${hours} hours` : `${Math.round(m * hours)}h`}</span>)}
        </div>
      </div>

      <ol className="tg-pd-rows" aria-hidden="true">
        {shown.map((row) => (
          <li key={`${row.name}-${row.hourlyUsd}`} className="tg-pd-row" data-ours={row.ours ? '' : undefined}>
            <LogoTile mark={row} />
            <span className="tg-pd-name"><b>{row.name}</b><small>{hourly(row.hourlyUsd)} an hour</small></span>
            <span className="tg-pd-track"><i style={{ transform: `scaleX(${(row.hourlyUsd * h) / scale})` }} /></span>
            <b className="tg-pd-total">{dollars(row.hourlyUsd * hours)}</b>
          </li>
        ))}
      </ol>
    </figure>
  );
}
