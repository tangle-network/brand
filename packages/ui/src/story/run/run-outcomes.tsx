import type { AgentRef } from '../agent';
import { runSeconds, runUsd } from './types';

export interface RunOutcome {
  id?: string;
  agent: AgentRef;
  sandboxId: string;
  durationMs: number;
  costUsd?: number;
  outcome: 'passed' | 'failed' | 'stopped';
  /** Tests passing before the agent started and after it finished. */
  tests?: { before: number; after: number; total: number };
  /** Files the agent changed. Lines added and removed show when they are known. */
  files?: { path: string; added?: number; removed?: number }[];
  /** Lines added and removed across every file, when only the total is known. */
  diff?: { added: number; removed: number };
  /** The commands the agent ran, in order, as it printed them. */
  commands?: string[];
  /** How many commands it ran, when the list is longer than what is shown. */
  commandCount?: number;
  /** The agent's last message, in its own words. */
  summary: string;
  /** The whole diff, shown when a reader opens the row. */
  patch?: string;
}

export interface RunOutcomesProps {
  rows: RunOutcome[];
  /** Commands shown per row before the rest fold away. Default 3. */
  commandLimit?: number;
}

function Tests({ tests, outcome }: { tests: NonNullable<RunOutcome['tests']>; outcome: RunOutcome['outcome'] }) {
  const { before, after, total } = tests;
  const pct = (n: number) => `${(n / Math.max(1, total)) * 100}%`;
  return <div className="sr-out-tests" data-outcome={outcome}>
    <dt>Tests</dt>
    <dd><span className="sr-out-meter" aria-hidden="true">
      <i className="sr-out-before" style={{ width: pct(Math.min(before, after)) }} />
      <i className="sr-out-gain" style={{ left: pct(Math.min(before, after)), width: pct(Math.max(0, after - before)) }} />
    </span>
    <span className="sr-out-v"><b>{before}</b> → <b>{after}</b> of {total}</span></dd>
  </div>;
}

/** What each agent actually did: the files it changed, its tests before and after, the commands it ran, its last message in
 * its own words, its time and its cost. A row with a patch opens to show the diff. */
export function RunOutcomes({ rows, commandLimit = 3 }: RunOutcomesProps) {
  return <div className="sr-out" role="list">
    {rows.map((row) => {
      const added = row.diff?.added ?? row.files?.reduce((sum, file) => sum + (file.added ?? 0), 0);
      const removed = row.diff?.removed ?? row.files?.reduce((sum, file) => sum + (file.removed ?? 0), 0);
      const known = row.diff != null || row.files?.some((file) => file.added != null);
      const commands = row.commands ?? [];
      const more = (row.commandCount ?? commands.length) - Math.min(commands.length, commandLimit);
      return <article key={row.id ?? row.sandboxId} className="sr-out-row" data-outcome={row.outcome} role="listitem" aria-label={`What ${row.agent.name} did`}>
        <header className="sr-out-who">
          <img src={row.agent.logo} alt="" />
          <span><b>{row.agent.name}</b>{row.agent.model && <small>{row.agent.model.name}</small>}</span>
          <span className="sr-out-badge" data-outcome={row.outcome}>{row.outcome}</span>
        </header>
        <div className="sr-out-work">
          <blockquote className="sr-out-said">{row.summary}</blockquote>
          {!!row.files?.length && <div className="sr-out-files">
            <span className="sr-out-k">Changed{known && added != null && removed != null ? <> <ins>+{added}</ins> <del>−{removed}</del></> : null}</span>
            <ul>{row.files.map((file) => <li key={file.path}><code>{file.path}</code>{file.added != null && <ins>+{file.added}</ins>}{file.removed != null && <del>−{file.removed}</del>}</li>)}</ul>
          </div>}
          {row.files?.length === 0 && <div className="sr-out-files"><span className="sr-out-k">Changed</span><span className="sr-out-none">no files</span></div>}
          {commands.length > 0 && <div className="sr-out-cmds">
            <span className="sr-out-k">Ran</span>
            <ol>
              {commands.slice(0, commandLimit).map((command, index) => <li key={index}><code>{command}</code></li>)}
              {more > 0 && <li className="sr-out-more">and {more} more</li>}
            </ol>
          </div>}
          {row.patch && <details className="sr-out-diff"><summary>Show the diff</summary><pre>{row.patch.split('\n').map((line, index) =>
            <span key={index} data-line={line.startsWith('+') && !line.startsWith('+++') ? 'add' : line.startsWith('-') && !line.startsWith('---') ? 'del' : undefined}>{line}{'\n'}</span>)}</pre></details>}
        </div>
        <dl className="sr-out-facts">
          {row.tests && <Tests tests={row.tests} outcome={row.outcome} />}
          <div><dt>Time</dt><dd>{runSeconds(row.durationMs)}</dd></div>
          {row.costUsd != null && <div><dt>Sandbox cost</dt><dd>{runUsd(row.costUsd)}</dd></div>}
          <div><dt>Sandbox</dt><dd className="sr-out-id">{row.sandboxId}</dd></div>
        </dl>
      </article>;
    })}
  </div>;
}
