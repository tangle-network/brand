import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { TerminalReplay } from '../../marketing/terminal-replay';
import { writeClipboard } from '../../utils/copy-text';
import type { AgentRef } from '../agent';
import { changedLines, tokenize, type CodeLanguage } from './highlight';
import { STORY_CODE_CSS } from './styles';
import { runClock, useMatch, useStoryClock, useStyleSheet } from './story-clock';

/** What fills the terminal: a recording of a real run, or a live view the product renders (sandbox-ui's TerminalView). */
export type TerminalSource = { kind: 'cast'; src: string; inputs?: string[] } | { kind: 'live'; node: ReactNode };

/** One program and the run it made. The source is the program exactly as it ran. */
export interface CodeRunProgram {
  source: string;
  terminal: TerminalSource;
  /** How long the recording runs; the loop restarts after it. A live terminal leaves it out. */
  durationMs?: number;
  /** A live run's start as a wall-clock time (Date.now()), for the elapsed time on its card. */
  startedAt?: number;
  /** The watch link the program printed. Leave it out when the program printed none: the row is drawn only from a real link.
   * `open` marks a link a viewer can open now: only then is it a link with a Copy button. */
  watch?: { url: string; label?: string; open?: boolean } | null;
  /** Lines that light while the recording plays the output they cause: `lines` is a 1-based inclusive range. */
  steps?: { lines: [number, number]; atMs: number }[];
  filename?: string;
  /** The prompt the program gave the agent, shown in full above its terminal: an agent's screen often cuts it short or has
   * scrolled it away by the part of the run the recording shows. */
  prompt?: string;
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
/** Where the editor and terminal stack and a recording is too wide to shrink: its text is wrapped at a readable size. */
const NARROW = '(max-width: 600px)';
const PULSE_MS = 2200;

function CopyChip({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = () => {
    const done = (next: 'done' | 'failed') => { setState(next); setTimeout(() => setState('idle'), 2000); };
    writeClipboard(text).then(() => done('done'), () => done('failed'));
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
  const live = program?.terminal.kind === 'live';
  const duration = live ? 0 : program?.durationMs ?? 0;
  const root = useRef<HTMLElement>(null);
  const narrow = useMatch(NARROW);
  const loopMs = live ? 0 : duration + HOLD_MS;
  const { ms, reduced } = useStoryClock(root, { loopMs, finishedMs: duration, clockMs, resetKey: `${active?.agent.id}:${language}` });
  const position = live ? ms : Math.min(ms, duration);
  // After a switch, the lines that differ from the agent shown before pulse for a moment. The first agent shown marks none.
  const [previous, setPrevious] = useState<{ id: string; at: number } | null>(null);
  useEffect(() => {
    if (!previous) return;
    const timer = setTimeout(() => setPrevious(null), PULSE_MS);
    return () => clearTimeout(timer);
  }, [previous]);
  const changed = useMemo(() => {
    const base = previous && agents.find((entry) => entry.agent.id === previous.id)?.programs[language]?.source;
    return new Set(program && base ? changedLines(program.source, base) : []);
  }, [agents, previous, language, program]);
  const lit = program?.steps?.findLast((step) => step.atMs <= position)?.lines;
  if (!active || !program) return null;
  const pick = (id: string) => {
    if (id !== active.agent.id) setPrevious({ id: active.agent.id, at: Date.now() });
    setActiveId(id);
    onSelect?.(id);
  };
  const tabId = (lang: CodeLanguage) => `sc-tab-${active.agent.id}-${lang}`;
  const timeOf = (own: CodeRunProgram | undefined, on: boolean) => {
    if (!own) return undefined;
    if (own.terminal.kind === 'live') return own.startedAt ? runClock(Math.max(0, Date.now() - own.startedAt)) : undefined;
    return runClock(on ? position : own.durationMs ?? 0);
  };
  return <section ref={root} className={['sc-panel', className].filter(Boolean).join(' ')} aria-label="Program and its run">
    {agents.length > 1 && <div className="sc-agents" role="radiogroup" aria-label="Agent">
      {agents.map((entry) => {
        const on = entry === active;
        const own = entry.programs[language] ?? Object.values(entry.programs)[0];
        const recorded = own?.terminal.kind === 'cast' && own.durationMs;
        const part = on && recorded ? Math.min(1, position / recorded) : 0;
        const time = timeOf(own, on);
        return <button key={entry.agent.id} type="button" role="radio" aria-checked={on} className="sc-agent" onClick={() => pick(entry.agent.id)}>
          <span className="sc-mark"><img src={entry.agent.logo} alt="" /></span>
          <span className="sc-agent-name"><b>{entry.agent.name}</b>{entry.agent.model && <small>{entry.agent.model.name}</small>}</span>
          {time && <span className="sc-agent-time">{time}</span>}
          {recorded ? <span className="sc-agent-bar" aria-hidden="true"><i style={{ transform: `scaleX(${part})` }} /></span> : null}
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
          <CodeLines key={previous?.at ?? 0} source={program.source} language={language} changed={changed} lit={lit} />
        </div>
        {install?.[language] && <div className="sc-install" data-code-scheme="dark">
          <span className="sc-install-line"><span className="sc-prompt" aria-hidden="true">$</span><code>{install[language]}</code></span>
          <CopyChip text={install[language]!} label="Copy the install command" />
        </div>}
      </div>
      <div className="sc-run">
        {program.prompt && <p className="sc-caption"><span className="sc-caption-label">Prompt</span><q>{program.prompt}</q></p>}
        <div className="sc-term" data-code-scheme="dark">
          {program.terminal.kind === 'live' ? program.terminal.node
            : <TerminalReplay key={`${active.agent.id}:${language}`} src={program.terminal.src} inputs={program.terminal.inputs}
              title={`${active.agent.name} running the ${LANGUAGE_NAME[language]} program`} positionMs={reduced ? Number.MAX_SAFE_INTEGER : position}
              fontSize={14} readable={narrow} />}
        </div>
        {program.watch && <div className="sc-watch" data-open={program.watch.open || undefined}>
          <span className="sc-watch-label">{program.watch.label ?? (program.watch.open ? 'Watch link' : 'The program printed')}</span>
          {program.watch.open ? <a className="sc-watch-url" href={program.watch.url} target="_blank" rel="noreferrer">{program.watch.url}</a>
            : <code className="sc-watch-url">{program.watch.url}</code>}
          {program.watch.open && <CopyChip text={program.watch.url} label="Copy the watch link" />}
        </div>}
      </div>
    </div>
  </section>;
}
