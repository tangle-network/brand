import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { TerminalReplay } from '../../marketing/terminal-replay';
import type { AgentRef } from '../agent';
import { changedLines, tokenize, type CodeLanguage } from './highlight';
import { STORY_CODE_CSS } from './styles';
import { runClock, useStoryClock, useStyleSheet } from './story-clock';

/** What fills the terminal: a recording of a real run, or a live view the product renders (sandbox-ui's TerminalView). */
export type TerminalSource = { kind: 'cast'; src: string; inputs?: string[] } | { kind: 'live'; node: ReactNode };

/** One program and the run it made. The source is the program exactly as it ran. */
export interface CodeRunProgram {
  source: string;
  terminal: TerminalSource;
  /** How long the recording runs; the loop restarts after it. */
  durationMs: number;
  /** The watch link the program printed. Leave it out when the program printed none: the row is drawn only from a real link. */
  watch?: { url: string; label?: string; open?: boolean } | null;
  /** Lines that light while the recording plays the output they cause: `lines` is a 1-based inclusive range. */
  steps?: { lines: [number, number]; atMs: number }[];
  filename?: string;
}

export interface CodeRunAgent {
  agent: AgentRef;
  programs: Partial<Record<CodeLanguage, CodeRunProgram>>;
}

export interface CodeRunPanelProps {
  agents: CodeRunAgent[];
  initialId?: string;
  initialLanguage?: CodeLanguage;
  /** The install command for each language. */
  install?: Partial<Record<CodeLanguage, string>>;
  onSelect?: (id: string) => void;
  /** A shared clock in milliseconds; without it the panel keeps its own, which runs only while the panel is in view. */
  clockMs?: number;
  className?: string;
}

const LANGUAGE_NAME: Record<CodeLanguage, string> = { typescript: 'TypeScript', python: 'Python' };
const HOLD_MS = 4000;

function CopyChip({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = () => {
    const done = (next: 'done' | 'failed') => { setState(next); setTimeout(() => setState('idle'), 2000); };
    if (!navigator.clipboard) return done('failed');
    navigator.clipboard.writeText(text).then(() => done('done'), () => done('failed'));
  };
  return <button type="button" className="sc-copy" data-copy-state={state} onClick={copy} aria-label={state === 'done' ? 'Copied' : label}>
    {state === 'done' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    <span>{state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy'}</span>
  </button>;
}

function CodeLines({ source, language, changed, lit }: { source: string; language: CodeLanguage; changed: Set<number>; lit?: [number, number] }) {
  const lines = useMemo(() => source.replace(/\n$/, '').split('\n').map((line) => tokenize(line, language)), [source, language]);
  return <pre className="sc-code" tabIndex={0} aria-label={`${LANGUAGE_NAME[language]} program`}><code>
    {lines.map((tokens, index) => {
      const n = index + 1, on = !!lit && n >= lit[0] && n <= lit[1];
      return <span key={index} className="sc-line" data-changed={changed.has(n) || undefined} data-lit={on || undefined}>
        <span className="sc-ln" aria-hidden="true">{n}</span>
        <span className="sc-src">{tokens.length ? tokens.map((token, i) => token.kind === 'plain' ? token.text
          : <span key={i} className={`sc-t-${token.kind}`}>{token.text}</span>) : ' '}</span>
      </span>;
    })}
  </code></pre>;
}

/**
 * Pick an agent and see the program that started it beside the run it made. The program is shown exactly as it ran,
 * with the lines that differ for this agent marked and the lines lit as the recording reaches the output they cause.
 * Under the terminal is the watch link the program printed, when it printed one.
 */
export function CodeRunPanel({ agents: given, initialId, initialLanguage = 'typescript', install, onSelect, clockMs, className }: CodeRunPanelProps) {
  useStyleSheet('tangle-story-code', STORY_CODE_CSS);
  const agents = given.filter((entry) => entry.programs.typescript || entry.programs.python); // an agent with no program has no run to show
  const [activeId, setActiveId] = useState(initialId ?? agents[0]?.agent.id);
  const active = agents.find((entry) => entry.agent.id === activeId) ?? agents[0];
  const languages = (['typescript', 'python'] as const).filter((language) => active?.programs[language]);
  const [chosen, setChosen] = useState<CodeLanguage>(initialLanguage);
  const language = languages.includes(chosen) ? chosen : languages[0] ?? 'typescript';
  const program = active?.programs[language];
  const root = useRef<HTMLElement>(null);
  const loopMs = (program?.durationMs ?? 0) + HOLD_MS;
  const { ms, reduced } = useStoryClock(root, { loopMs, finishedMs: program?.durationMs ?? 0, clockMs, resetKey: `${active?.agent.id}:${language}` });
  const position = Math.min(ms, program?.durationMs ?? 0);
  // Lines that differ from the first agent's program in the same language.
  const changed = useMemo(() => {
    const base = agents.find((entry) => entry !== active && entry.programs[language])?.programs[language]?.source;
    return new Set(program && base ? changedLines(program.source, base) : []);
  }, [agents, active, language, program]);
  const lit = program?.steps?.findLast((step) => step.atMs <= position)?.lines;
  if (!active || !program) return null;
  const pick = (id: string) => { setActiveId(id); onSelect?.(id); };
  const tabId = (lang: CodeLanguage) => `sc-tab-${active.agent.id}-${lang}`;
  return <section ref={root} className={['sc-panel', className].filter(Boolean).join(' ')} aria-label="Program and its run">
    {agents.length > 1 && <div className="sc-agents" role="radiogroup" aria-label="Agent">
      {agents.map((entry) => {
        const on = entry === active;
        const own = entry.programs[language] ?? Object.values(entry.programs)[0];
        const part = on && own ? Math.min(1, position / own.durationMs) : 0;
        return <button key={entry.agent.id} type="button" role="radio" aria-checked={on} className="sc-agent" onClick={() => pick(entry.agent.id)}>
          <span className="sc-mark"><img src={entry.agent.logo} alt="" /></span>
          <span className="sc-agent-name"><b>{entry.agent.name}</b>{entry.agent.model && <small>{entry.agent.model.name}</small>}</span>
          {own && <span className="sc-agent-time">{runClock(on ? position : own.durationMs)}</span>}
          <span className="sc-agent-bar" aria-hidden="true"><i style={{ transform: `scaleX(${part})` }} /></span>
        </button>;
      })}
    </div>}
    <div className="sc-split">
      <div className="sc-editor" data-code-scheme="light">
        <div className="sc-editor-bar">
          <div role="tablist" aria-label="Language" className="sc-tabs">
            {languages.map((lang) => <button key={lang} id={tabId(lang)} type="button" role="tab" aria-selected={lang === language}
              aria-controls={`${tabId(lang)}-panel`} className="sc-tab" onClick={() => setChosen(lang)}>{LANGUAGE_NAME[lang]}</button>)}
          </div>
          {program.filename && <span className="sc-file">{program.filename}</span>}
          <CopyChip text={program.source} label={`Copy the ${LANGUAGE_NAME[language]} program`} />
        </div>
        <div role="tabpanel" id={`${tabId(language)}-panel`} aria-labelledby={tabId(language)} className="sc-editor-body">
          <CodeLines source={program.source} language={language} changed={changed} lit={lit} />
        </div>
        {install?.[language] && <div className="sc-install" data-code-scheme="dark">
          <span className="sc-prompt" aria-hidden="true">$</span><code>{install[language]}</code>
          <CopyChip text={install[language]!} label="Copy the install command" />
        </div>}
      </div>
      <div className="sc-run">
        <div className="sc-term" data-code-scheme="dark">
          {program.terminal.kind === 'live' ? program.terminal.node
            : <TerminalReplay key={`${active.agent.id}:${language}`} src={program.terminal.src} inputs={program.terminal.inputs}
              title={`${active.agent.name} running the ${LANGUAGE_NAME[language]} program`} positionMs={reduced ? Number.MAX_SAFE_INTEGER : position}
              readable fontSize={12} />}
        </div>
        {program.watch && <div className="sc-watch">
          <span className="sc-watch-label">{program.watch.label ?? 'Watch link'}</span>
          {program.watch.open ? <a className="sc-watch-url" href={program.watch.url} target="_blank" rel="noreferrer">{program.watch.url}</a>
            : <code className="sc-watch-url">{program.watch.url}</code>}
          <CopyChip text={program.watch.url} label="Copy the watch link" />
        </div>}
      </div>
    </div>
  </section>;
}
