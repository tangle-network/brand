import { ChevronDown } from 'lucide-react';
import { Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ProductMark, productMarkId } from '../primitives/product-mark';
import { InstallRow } from './install-row';
import { TerminalReplay } from './terminal-replay';

/** Where and when a harness's terminal recording was made. `ok` is false when the capture did not finish. */
export interface HarnessCapture { url: string; ok: boolean; recordedAt: string; sandboxId: string; harnessVersion: string; cliVersion: string; durationMs: number }
export interface Harness {
  id: string;
  name: string;
  /** Optional artwork override. The shared product catalog supplies marks by id or name. */
  logo?: string;
  version?: string;
  description?: string;
  /** The tool’s own terminal command. */
  command?: string;
  /** Optional setup command when a hosted launch is unavailable. */
  setupCommand?: string;
  /** The create flow with this harness chosen. `null` shows the CLI command instead; omitted, it fills `hrefTemplate`. */
  launchHref?: string | null;
  /** A recording of the harness's terminal session. `null` says none exists yet. */
  capture?: HarnessCapture | null;
  /** Text typed into the recorded session, marked on the scrub bar. */
  inputs?: string[];
}

export interface HarnessStripProps {
  harnesses: Harness[];
  /** Each tile's link, `{id}` replaced by the harness id. */
  hrefTemplate?: string;
  liveLabel?: string;
  children?: ReactNode;
  /** Shown when a harness has no `launchHref`. */
  commandTemplate?: string;
}

const fill = (template: string, id: string) => template.replace('{id}', encodeURIComponent(id));
const date = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

function Logo({ harness }: { harness: Harness }) {
  return harness.logo ? <img src={harness.logo} alt="" width={44} height={44} loading="lazy" /> : <ProductMark name={productMarkId(harness.id) ?? harness.name} size="var(--harness-mark-size)" decorative />;
}

function Panel({ harness, id, href, command, origin }: { origin: string; harness: Harness; id: string; href: string | null; command: string }) {
  const capture = harness.capture?.ok ? harness.capture : null;
  return <div id={id} className="mk-harness-panel" role="region" aria-label={harness.name} style={{ transformOrigin: origin }}>
    {capture ? <>
      <TerminalReplay readable fontSize={15} key={capture.url} src={capture.url} inputs={harness.inputs} title={`${harness.name} terminal session, recorded`} />
      <p className="mk-provenance">
        <span>{harness.name} <b>{capture.harnessVersion}</b></span>
        <span>recorded <b>{date(capture.recordedAt)}</b></span>
        <span>sandbox <b>{capture.sandboxId}</b></span>
        <span>tangle CLI <b>{capture.cliVersion}</b></span>
      </p>
    </> : <p className="mk-harness-detail-name">Start {harness.name}</p>}
    <div className="mk-harness-action">
      {href
        ? <a className="mk-btn mk-primary" href={href} data-track="harness-run-live" data-harness={harness.id}>Run it live</a>
        : <InstallRow command={command} />}
    </div>
  </div>;
}

export function HarnessStrip({ harnesses, hrefTemplate, liveLabel, children, commandTemplate = 'tangle sandbox create --backend {id}' }: HarnessStripProps) {
  const grid = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [picked, setPicked] = useState<number | null>(null);
  const [focus, setFocus] = useState(0);
  const [columns, setColumns] = useState(1);
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => setColumns(getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length || 1);
    measure();
    const observer = new ResizeObserver(measure); observer.observe(el);
    return () => observer.disconnect();
  }, [harnesses.length]);
  const move = (index: number) => { setFocus(index); grid.current?.querySelectorAll<HTMLElement>('.mk-harness')[index]?.focus(); };
  const keys = (event: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns };
    if (event.key === 'Escape' && picked != null) { event.preventDefault(); setPicked(null); move(picked); return; }
    if (!(event.target as HTMLElement).matches('.mk-harness')) return; // keys inside the open panel belong to its controls
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? harnesses.length - 1 : step[event.key] != null ? focus + step[event.key] : null;
    if (next == null || next < 0 || next >= harnesses.length) return;
    event.preventDefault(); move(next);
  };
  const harness = picked == null ? null : harnesses[picked];
  // The panel opens under the chosen tile's row and spans the grid's width.
  const after = picked == null ? -1 : Math.min(harnesses.length, Math.ceil((picked + 1) / columns) * columns) - 1;
  return (
    <div className="mk mk-harnesses">
      {children && (
        <div className="mk-live-slot" role="group" aria-label={liveLabel}>
          {children}
        </div>
      )}
      <div className="mk-harness-grid" ref={grid} onKeyDown={keys}>
        {harnesses.map((item, index) => (
          <Fragment key={item.id}>
            <button type="button" className="mk-harness" tabIndex={index === focus ? 0 : -1}
              aria-expanded={index === picked} aria-controls={index === picked ? panelId : undefined}
              data-track="harness-select" data-harness={item.id} onFocus={() => setFocus(index)}
              onClick={() => setPicked(index === picked ? null : index)}>
              <span className="mk-harness-mark"><Logo harness={item} /></span>
              <span className="mk-harness-title"><b>{item.name}</b>{item.description && <span>{item.description}</span>}</span>
              <code><span aria-hidden="true">$ </span>{item.command ?? commandTemplate.replace('{id}', item.id)}</code>
              <ChevronDown className="mk-harness-chevron" size={16} aria-hidden="true" />
            </button>
            {index === after && harness && <Panel key={harness.id} harness={harness} id={panelId}
              origin={`${(((picked! % columns) + 0.5) / columns) * 100}% top`}
              href={harness.launchHref === undefined ? (hrefTemplate ? fill(hrefTemplate, harness.id) : null) : harness.launchHref}
              command={harness.setupCommand ?? commandTemplate.replace('{id}', harness.id)} />}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
