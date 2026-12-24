import { FileChanges } from '../../files/file-changes';
import { ProductMark } from '../../primitives/product-mark';
import { statusMeta, runStateLabel } from '../../run/status-meta';
import { useId } from 'react';
import { Sprite, spriteFor } from '../../primitives/sprite';
import type { AgentRef } from '../agent';
import { runSeconds, runUsd } from './types';

export interface RunOutcome {
  id?: string;
  agent: AgentRef;
  sandboxId: string;
  durationMs: number;
  costUsd?: number;
  outcome: 'passed' | 'failed' | 'stopped' | 'running' | 'waiting' | 'needs-you';
  /** The original result, log or changed file. */
  evidence?: { href: string; label: string };
  /** Tests passing before the agent started and after it finished. */
  tests?: { before: number; after: number; total: number };
  /** A measured result, such as a benchmark before and after the run. It leads the row, and its `result` replaces the
   * outcome on the badge: `{ label: 'bench/parse.js', before: '1,330 ms', after: '224 ms', result: '5.9× faster' }`. */
  measure?: { label: string; before: string; after: string; result: string };
  /** Files the agent changed. Lines added and removed show when they are known. */
  files?: { path: string; added?: number; removed?: number }[];
  /** Lines added and removed across every file, when only the total is known. */
  diff?: { added: number; removed: number };
  /** The commands the agent ran, in order, as it printed them. */
  commands?: string[];
  /** How many commands it ran, when the list is longer than what is shown. */
  commandCount?: number;
  /** The agent's last message, in its own words. Leave it empty when the agent never wrote one. */
  summary: string;
  /** The whole diff, shown when a reader opens the row. */
  patch?: string;
}

export interface RunOutcomesProps {
  rows: RunOutcome[];
  /** Commands shown per row before the rest fold away. Default 3. Tests and builds come first, then writes. */
  commandLimit?: number;
  /** Open every diff, for a page that leads with the change itself. */
  openDiffs?: boolean;
}

const CHECKS = /(^|[;&|(\s])(npm (run )?test|npm run (build|bench)|pnpm (run )?(test|build)|yarn (test|build)|node --test|node bench|pytest|cargo (test|build|bench)|go test|make( |$)|vitest|jest|tsc)/;
const WRITES = /(cat\s*>|tee\s|apply_patch|>\s*\S+\.\w+\s*<<|sed -i|perl -pi|git apply|mv\s|cp\s)/;
/** Where a command wrote, when it is plain to read: `cat > src/cron.js <<'EOF'` wrote src/cron.js. */
function wrote(command: string) {
  const target = command.match(/(?:cat\s*>|tee(?:\s+-a)?\s+)\s*([^\s<>|;&]+)/)?.[1] ?? command.match(/sed -i\S*\s+(?:'[^']*'|"[^"]*"|\S+)\s+([^\s|;&]+)/)?.[1];
  return target ? `wrote ${target}` : command;
}
/** The commands worth showing first: tests and builds, then writes. Reading files (ls, cat, head, grep) folds into "and N more". */
export function rankCommands(commands: string[]) {
  const checks = commands.filter((command) => CHECKS.test(command));
  const writes = commands.filter((command) => !CHECKS.test(command) && WRITES.test(command)).map(wrote);
  return [...new Set([...checks, ...writes])];
}

/** A result reads as a phrase elsewhere ("no change"), and starts with a capital when it leads a card. */
const headline = (result: string) => result.charAt(0).toUpperCase() + result.slice(1);

/** What each agent actually did: the files it changed, its tests before and after, the commands it ran, its last message in
 * its own words, its time and its cost. A row with a patch opens to show the diff. */
export function RunOutcomes({ rows, commandLimit = 3, openDiffs }: RunOutcomesProps) {
  const id = useId();
  return <div className="sr-out" role="list">
    {rows.map((row, index) => {
      const added = row.diff?.added ?? row.files?.reduce((sum, file) => sum + (file.added ?? 0), 0);
      const removed = row.diff?.removed ?? row.files?.reduce((sum, file) => sum + (file.removed ?? 0), 0);
      const known = row.diff != null || row.files?.some((file) => file.added != null);
      const commands = rankCommands(row.commands ?? []).slice(0, commandLimit);
      const more = (row.commandCount ?? row.commands?.length ?? 0) - commands.length;
      const label = runStateLabel(row.outcome);
      const leadWithCount = row.outcome === 'passed';
      const title = (row.measure && headline(row.measure.result)) ?? (leadWithCount && row.tests ? `${row.tests.after} of ${row.tests.total}` : label);
      const hasHistory = !!(row.commands?.length || row.commandCount || row.files || row.summary || row.patch);
      const historyId = `${id}-record-${index}`;
      return <article key={row.id ?? row.sandboxId} className="sr-out-row" data-outcome={row.outcome} role="listitem" aria-label={`What ${row.agent.name} did`}
        style={{ '--sr-state': `var(${statusMeta(row.outcome).token})` } as React.CSSProperties}>
        <header className="sr-out-verdict">
          <div className="sr-out-reading">
            <h3 data-verdict={title === label || undefined}>{title}</h3>
            {row.tests && !row.measure && <p>{!leadWithCount && <b>{row.tests.after} of {row.tests.total} </b>}checks passed · {row.tests.before} before</p>}
            {row.measure && <p>{row.measure.label} · {row.measure.before} → <b>{row.measure.after}</b></p>}
            {(row.measure || (row.tests && leadWithCount)) && <span className="sr-out-state"><i />{label}</span>}
          </div>
          {(row.measure || row.tests) && <Sprite className="sr-out-art" size={96}
            name={spriteFor(row.files?.length === 1 ? { filename: row.files[0].path } : "run")} />}
        </header>
        {row.evidence ? <a className="sr-out-link" href={row.evidence.href}>{row.evidence.label} <span aria-hidden="true">↗</span></a>
          : hasHistory && <a className="sr-out-link" href={`#${historyId}`} onClick={() => {
            const record = document.getElementById(historyId) as HTMLDetailsElement | null;
            if (record) { record.open = true; record.querySelector('summary')?.focus(); }
          }}>{row.patch ? 'View the diff' : 'View run record'} <span aria-hidden="true">↓</span></a>}
        <div className="sr-out-who">
          <span className="sr-mark"><ProductMark name={row.agent.name} seed={row.agent.id} productId={row.agent.productId} src={row.agent.logo} size={26} decorative /></span>
          <span><b>{row.agent.name}</b>{row.agent.model && <small>{row.agent.model.name}</small>}</span>
          <span className="sr-out-time">{runSeconds(row.durationMs)}{row.costUsd != null && <> · {runUsd(row.costUsd)}</>}</span>
        </div>
        {row.measure && row.tests && <p>{row.tests.after} of {row.tests.total} checks passed · {row.tests.before} before</p>}
        {row.summary && <blockquote className="sr-out-said">{row.summary}</blockquote>}
        {hasHistory && <details id={historyId} open={openDiffs || undefined} className="sr-out-record" data-local={!row.evidence || undefined}
          onToggle={event => {
            const record = event.currentTarget;
            if (!record.open && record.contains(document.activeElement))
              record.closest('article')?.querySelector<HTMLAnchorElement>('.sr-out-link')?.focus();
          }}>
          <summary>Run details</summary>
          <div className="sr-out-work">
          {row.patch && <div className="sr-out-patch"><FileChanges patch={row.patch} /></div>}
          <code className="sr-out-id">{row.sandboxId}</code>
          {!!row.files?.length && <div className="sr-out-files">
            <span className="sr-out-k">Changed{known && added != null && removed != null ? <> <ins>+{added}</ins> <del>−{removed}</del></> : null}</span>
            <ul>{row.files.map((file) => <li key={file.path}><code>{file.path}</code>{file.added != null && <ins>+{file.added}</ins>}{file.removed != null && <del>−{file.removed}</del>}</li>)}</ul>
          </div>}
          {row.files?.length === 0 && <div className="sr-out-files"><span className="sr-out-k">Changed</span><span className="sr-out-none">no files</span></div>}
          {(commands.length > 0 || more > 0) && <div className="sr-out-cmds">
            <span className="sr-out-k">Ran</span>
            <ol>
              {commands.map((command, index) => <li key={index}><code data-wrote={command.startsWith('wrote ') || undefined}>{command}</code></li>)}
              {more > 0 && <li className="sr-out-more">{commands.length ? `and ${more} more` : `${more} commands`}</li>}
            </ol>
          </div>}
          </div>
        </details>}
      </article>;
    })}
  </div>;
}
