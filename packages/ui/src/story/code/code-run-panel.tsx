import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pause, Play, Terminal } from 'lucide-react';
import { TerminalReplay } from '../../marketing/terminal-replay';
import { ProductMark, productMarkId } from '../../primitives/product-mark';
import { CopyButton } from '../../markdown/code-block';
import type { AgentRef } from '../agent';
import { changedLines, tokenize, type CodeLanguage } from './highlight';
import { STORY_CODE_CSS } from './styles';
import { runClock, useStoryClock, useStyleSheet } from './story-clock';
import { DIFF_TINTS } from '../terminal-colors';
import { RichFileTree } from '../../files/rich-file-tree';
import { useFollowTail } from '../../hooks/use-follow-tail';
import { readRun, type FileRun } from './run-events';
import terminalArt from './run-terminal.png';
import typescriptMark from './typescript.svg';
import pythonMark from './python.svg';
import { SandboxName } from '../sandbox-name';

/** The panel's terminal keeps the box's own colours, with diffs drawn as a quiet tint (see DIFF_TINTS). */
const PANEL_THEME = { extendedAnsi: DIFF_TINTS };

/** What fills the terminal: a recording of a real run, or a live view the product renders (sandbox-ui's TerminalView). */
export type TerminalSource = { kind: 'cast'; src: string; inputs?: string[] } | { kind: 'live'; node: ReactNode };

/** One program and the run it made. The source is the program exactly as it ran. */
export interface CodeRunProgram {
  source: string;
  terminal: TerminalSource;
  /** The id issued by Tangle for this recording or live terminal, including its region. */
  sandboxId?: string;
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
  /** The prompt the program gave the agent. It is drawn as the terminal's first line, in a box three lines tall, so the
   * panel keeps its height whichever agent is picked. */
  prompt?: string;
  /** The line the editor opens at, such as the start of the profile, so what changes between agents is in view. */
  focusLine?: number;
}

export interface CodeRunAgent {
  agent: AgentRef;
  programs: Partial<Record<CodeLanguage, CodeRunProgram>>;
  /** A result shared by the language examples, such as a score plot from this recording. */
  result?: ReactNode;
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
  /** When a recording ends, rest on it, then pick the next agent. The bar under each agent is the only timer. */
  autoAdvance?: boolean;
  /** Draw the clip's time on the agent cards. Default true. */
  clock?: boolean;
  className?: string;
}

const LANGUAGE_NAME: Record<CodeLanguage, string> = { typescript: 'TypeScript', python: 'Python' };
const HOLD_MS = 4000;
/** With autoAdvance, how long the last frame rests before the next agent. */
const NEXT_MS = 2500;
const PULSE_MS = 2200;
/** A phone never draws terminal text under this size: the clip keeps its columns and scrolls sideways instead. */
const MIN_TERM_PX = 13;

function CodeLines({ source, language, changed, lit, focusLine, focusRevision }: { source: string; language: CodeLanguage | 'text'; changed?: Set<number>; lit?: readonly [number, number]; focusLine?: number; focusRevision?: unknown }) {
  const pre = useRef<HTMLPreElement>(null);
  // Open at the focus line: the editor body scrolls so the line sits one line under its top edge. It waits a frame, for
  // the panel's stylesheet (written by the panel's own effect, which runs after this one) to give the body its height.
  useEffect(() => {
    if (!focusLine) return;
    const frame = requestAnimationFrame(() => {
      const body = pre.current?.parentElement, line = pre.current?.children[0]?.children[focusLine - 1];
      if (body && line instanceof HTMLElement) body.scrollTop = Math.max(0, line.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - line.offsetHeight - 4);
    });
    return () => cancelAnimationFrame(frame);
  }, [source, focusLine, focusRevision]);
  const lines = useMemo(() => source.replace(/\n$/, '').split('\n').map((line) => language === 'text' ? [{ kind: 'plain', text: line }] : tokenize(line, language)), [source, language]);
  return <pre ref={pre} className="sc-code" tabIndex={0} aria-label={language === 'text' ? 'File contents' : `${LANGUAGE_NAME[language]} program`}><code>
    {lines.map((tokens, index) => {
      const n = index + 1, on = !!lit && n >= lit[0] && n <= lit[1];
      return <span key={index} className="sc-line" data-changed={changed?.has(n) || undefined} data-lit={on || undefined}>
        <span className="sc-ln" aria-hidden="true">{n}</span>
        <span className="sc-src">{tokens.length ? tokens.map((token, i) => token.kind === 'plain' ? token.text
          : <span key={i} className={`sc-t-${token.kind}`}>{token.text}</span>) : ' '}</span>
      </span>;
    })}
  </code></pre>;
}

type Source = Pick<CodeRunProgram, 'source' | 'filename' | 'focusLine'>;
type Programs<T extends Source> = Partial<Record<CodeLanguage, T>>;

function useProgram<T extends Source>(programs: Programs<T> | undefined, initialLanguage: CodeLanguage) {
  const languages = (['typescript', 'python'] as const).filter((language) => programs?.[language]);
  const [chosen, setChosen] = useState<CodeLanguage>(initialLanguage);
  const language = languages.includes(chosen) ? chosen : languages[0] ?? 'typescript';
  const program = programs?.[language];
  return { languages, language, setChosen, program };
}

type EditorProps = ReturnType<typeof useProgram> & {
  program: Source;
  result?: ReactNode;
  install?: CodeRunPanelProps['install'];
  changed?: Set<number>;
  lit?: readonly [number, number];
  resetKey?: number;
};

function Editor({ languages, language, setChosen, program, install, changed, lit, resetKey, result }: EditorProps) {
  const panelId = useId();
  const tabId = (lang: CodeLanguage) => `${panelId}-${lang}`;
  function switchTab(event: React.KeyboardEvent<HTMLDivElement>) {
    const i = languages.indexOf(language);
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: languages.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const lang = languages[(next + languages.length) % languages.length];
    setChosen(lang);
    document.getElementById(tabId(lang))?.focus();
  }
  return <div className="sc-editor" data-code-scheme="light">
    <div className="sc-editor-bar">
      <div role="tablist" aria-label="Language" className="sc-tabs" onKeyDown={switchTab}>
        {languages.map((lang) => <button key={lang} id={tabId(lang)} type="button" role="tab" aria-selected={lang === language}
          aria-controls={panelId} tabIndex={lang === language ? 0 : -1} className="sc-tab" onClick={() => setChosen(lang)}><span aria-hidden="true" className="sc-language-mark" style={{ maskImage: `url("${(lang === 'python' ? pythonMark : typescriptMark).replaceAll('"', '%22')}")` }} />{LANGUAGE_NAME[lang]}</button>)}
      </div>
      {program.filename && <span className="sc-file">{program.filename}</span>}
      <CopyButton className="sc-copy" label="Copy" text={program.source} aria-label={`Copy the ${LANGUAGE_NAME[language]} program`} />
    </div>
    <div role="tabpanel" id={panelId} aria-labelledby={tabId(language)} className="sc-editor-body">
      <CodeLines key={resetKey} source={program.source} language={language} changed={changed} lit={lit} focusLine={program.focusLine} />
    </div>
    {result != null && <div className="sc-result">{result}</div>}
    {install?.[language] && <div className="sc-install" data-code-scheme="dark">
      <span className="sc-install-line"><span className="sc-prompt" aria-hidden="true">$</span><code>{install[language]}</code></span>
      <CopyButton className="sc-copy" label="Copy" text={install[language]!} aria-label="Copy the install command" />
    </div>}
  </div>;
}

export interface ProgramEditorProps {
  programs: Programs<Source>;
  initialLanguage?: CodeLanguage;
  install?: CodeRunPanelProps['install'];
  className?: string;
}

/** The same editor beside a different result, such as the pages in AgentProductsGrid.
 * Open each language at its own focus line and copy the whole program. */
export function ProgramEditor({ programs, initialLanguage = 'typescript', install, className }: ProgramEditorProps) {
  useStyleSheet('tangle-story-code', STORY_CODE_CSS);
  const editor = useProgram(programs, initialLanguage);
  if (!editor.program) return null;
  const line = editor.program.focusLine;
  return <div className={['sc-panel', 'sc-standalone', className].filter(Boolean).join(' ')}>
    <Editor {...editor} program={editor.program} install={install} lit={line ? [line, line] : undefined} />
  </div>;
}

/**
 * Pick an agent and see the program that started it beside the run it made. The program is shown exactly as it ran,
 * with the lines that differ for this agent marked and the lines lit as the recording reaches the output they cause.
 * Under the terminal is the watch link the program printed, when it printed one.
 */
function AgentMark({ agent, size }: { agent: AgentRef; size: number }) {
  return productMarkId(agent.id) ? <ProductMark name={agent.id} decorative size={size} /> :
    <img src={agent.logo} alt="" width={size} height={size} />;
}

function RecordedRun({ agents: given, initialId, initialLanguage = 'typescript', install, onSelect, clockMs, autoAdvance = false, clock = true, className }: CodeRunPanelProps) {
  const agents = given.filter((entry) => entry.programs.typescript || entry.programs.python); // an agent with no program has no run to show
  const [activeId, setActiveId] = useState(initialId ?? agents[0]?.agent.id);
  const active = agents.find((entry) => entry.agent.id === activeId) ?? agents[0];
  const editor = useProgram(active?.programs, initialLanguage);
  const { program, language } = editor;
  const live = program?.terminal.kind === 'live';
  const duration = live ? 0 : program?.durationMs ?? 0;
  const root = useRef<HTMLElement>(null);
  const advancing = autoAdvance && agents.length > 1 && clockMs === undefined;
  // An advancing panel never wraps: it moves on to the next agent first.
  const loopMs = live ? 0 : advancing ? duration + NEXT_MS + 60_000 : duration + HOLD_MS;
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
  // The terminal's width picks its text size: wide enough, the clip is drawn to fit; on a phone it keeps 12 px and scrolls.
  const term = useRef<HTMLDivElement>(null);
  const [termWidth, setTermWidth] = useState(0);
  useEffect(() => {
    const el = term.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setTermWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const narrow = termWidth > 0 && termWidth < 560;
  const pick = (id: string) => {
    if (!active || id !== active.agent.id) setPrevious({ id: active?.agent.id ?? id, at: Date.now() });
    setActiveId(id);
    onSelect?.(id);
  };
  // Advance once the clip has played from its start (`fresh`), so the render after a switch, which still carries the old
  // clip's time until the clock resets, cannot advance a second time.
  const next = agents[(agents.indexOf(active as CodeRunAgent) + 1) % Math.max(1, agents.length)];
  const key = `${active?.agent.id}:${language}`;
  const fresh = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (ms < 500) { fresh.current = key; return; }
    if (advancing && !live && !reduced && duration > 0 && ms >= duration + NEXT_MS && fresh.current === key && next) {
      fresh.current = undefined;
      pick(next.agent.id);
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!active || !program) return null;
  const timeOf = (own: CodeRunProgram | undefined, on: boolean) => {
    if (!own || !clock) return undefined;
    if (own.terminal.kind === 'live') return own.startedAt ? runClock(Math.max(0, Date.now() - own.startedAt)) : undefined;
    return runClock(on ? position : own.durationMs ?? 0);
  };
  return <section ref={root} className={['sc-panel', className].filter(Boolean).join(' ')} aria-label="Program and its run">
    {agents.length > 1 && <div className="sc-agents" data-count={agents.length} role="radiogroup" aria-label="Agent">
      {agents.map((entry) => {
        const on = entry === active;
        const own = entry.programs[language] ?? Object.values(entry.programs)[0];
        const recorded = own?.terminal.kind === 'cast' && own.durationMs;
        const part = on && recorded ? Math.min(1, position / recorded) : 0;
        const time = timeOf(own, on);
        return <button key={entry.agent.id} type="button" role="radio" aria-checked={on} className="sc-agent" onClick={() => pick(entry.agent.id)}>
          <span className="sc-mark"><AgentMark agent={entry.agent} size={28}/></span>
          <span className="sc-agent-name"><b>{entry.agent.name}</b>{entry.agent.model && <small>{entry.agent.model.name}</small>}</span>
          {time && <span className="sc-agent-time">{time}</span>}
          {recorded ? <span className="sc-agent-bar" aria-hidden="true"><i style={{ transform: `scaleX(${part})` }} /></span> : null}
        </button>;
      })}
    </div>}
    <div className="sc-split">
      <Editor {...editor} program={program} install={install} changed={changed} lit={lit} resetKey={previous?.at} result={active.result} />
      <div className="sc-run">
        <div className="sc-term" data-code-scheme="dark">
          {(agents.length === 1 || program.sandboxId) && <header className="sc-location">
            {agents.length === 1 && <span className="sc-terminal-agent"><AgentMark agent={active.agent} size={18}/>{active.agent.name}</span>}
            {program.sandboxId && <SandboxName id={program.sandboxId} />}
          </header>}
          {program.prompt && <p className="sc-term-prompt"><b aria-hidden="true">❯ </b>{program.prompt}</p>}
          <div className="sc-term-screen" ref={term} data-narrow={narrow || undefined}>
            {program.terminal.kind === 'live' ? program.terminal.node
              : <div className="sc-term-wide"><TerminalReplay key={`${active.agent.id}:${language}:${narrow}`} src={program.terminal.src} inputs={program.terminal.inputs}
                title={`${active.agent.name} running the ${LANGUAGE_NAME[language]} program`} positionMs={reduced ? Number.MAX_SAFE_INTEGER : position}
                fontSize={narrow ? MIN_TERM_PX : 14} theme={PANEL_THEME} /></div>}
          </div>
        </div>
        {program.watch && <div className="sc-watch" data-open={program.watch.open || undefined}>
          <span className="sc-watch-label">{program.watch.label ?? (program.watch.open ? 'Watch link' : 'The program printed')}</span>
          {program.watch.open ? <a className="sc-watch-url" href={program.watch.url} target="_blank" rel="noreferrer">{program.watch.url}</a>
            : <code className="sc-watch-url">{program.watch.url}</code>}
          {program.watch.open && <CopyButton className="sc-copy" label="Copy" text={program.watch.url} aria-label="Copy the watch link" />}
        </div>}
      </div>
    </div>
  </section>;
}

type ReadingPosition = { path: string; source?: string; lines?: readonly [number, number] };

function FileRunView({ run, className }: { run: FileRun; className?: string }) {
  const state = useMemo(() => readRun(run), [run.files, run.events, run.gitStatus]);
  const [paused, setPaused] = useState<ReadingPosition | null>(null);
  const target = state.location?.path;
  const path = target ?? state.sources.keys().next().value ?? '';
  const shown = paused ?? { path, source: state.sources.get(path), lines: state.location?.lines };
  const outputRef = useRef<HTMLPreElement>(null);
  const tail = useFollowTail(outputRef, { identity: run.id, content: state.output, requireScrollInput: true });
  const paths = useMemo(() => [...state.sources.keys()], [state.sources]);
  const action = state.location?.type;
  const verb = action === 'ran' ? 'Ran' : action === 'edited' ? 'Edited' : 'Opened';
  const language = shown.path.endsWith('.py') ? 'python' : /\.[cm]?tsx?$/.test(shown.path) ? 'typescript' : 'text';
  return <section className={['sc-panel sc-workbench', className].filter(Boolean).join(' ')} aria-label={run.title}>
    <header className="sc-job">
      <img src={terminalArt} alt="" width={64} height={64} />
      <div className="sc-job-name"><h2>{run.title}</h2>
        <p>{state.exitCode === undefined ? (state.workingPath ? <>{verb}<span className="sc-route" aria-hidden="true" /><code>{target}</code></> : state.output ? 'Running command' : 'Waiting for a file') :
          state.exitCode === 0 ? 'Command finished successfully' : `Command exited with code ${state.exitCode}`}</p>
      </div>
      <button type="button" className="sc-follow" aria-label={paused ? 'Resume following' : 'Pause following'} data-following={!paused} onClick={() => setPaused(paused ? null : shown)}>
        {paused ? <Play size={16}/> : <Pause size={16}/>} <span>{paused ? 'Resume' : 'Pause'}<span className="sc-follow-word"> following</span></span>
      </button>
    </header>
    <div className="sc-inspect">
      <RichFileTree paths={paths} search={false} selectedPath={shown.path} workingPath={state.workingPath}
        gitStatus={state.gitStatus} header={<strong className="sc-files-heading">Files</strong>}
        className="sc-file-index" height="var(--sc-tree-height)"
        onSelect={path => { if (state.sources.has(path)) setPaused({ path, source: state.sources.get(path) }); }} />
      <div className="sc-reading">
        <div className="sc-editor">
          <div className="sc-editor-bar sc-source-label">
            <strong>{shown.path || 'File contents'}</strong>
            {shown.lines && <span>{shown.lines[0] === shown.lines[1] ? `Line ${shown.lines[0]}` : `Lines ${shown.lines.join('–')}`}</span>}
            {shown.source !== undefined && <CopyButton className="sc-copy" label="Copy" key={shown.path} text={shown.source} aria-label="Copy file contents"/>}
          </div>
          <div className="sc-editor-body">
            {shown.source === undefined ? <p className="sc-no-source">{shown.path ? 'File contents unavailable.' : 'Waiting for a file.'}</p> :
              <CodeLines key={shown.path} source={shown.source} language={language} lit={shown.lines} focusLine={paused ? undefined : shown.lines?.[0]} focusRevision={paused ? undefined : state.location} />}
          </div>
        </div>
        <div className="sc-output" data-code-scheme="dark">
          <h3><Terminal size={18} aria-hidden="true"/>Command output{tail.unseen && !tail.atBottom && <button type="button" className="sc-tail" onClick={() => tail.jump()}>Latest output</button>}</h3>
          <pre ref={outputRef} tabIndex={0} aria-label="Command output">{state.output || 'No output yet.'}</pre>
        </div>
      </div>
    </div>
  </section>;
}

/** Supply an ordered event history to follow files, or programs for the recorded/live terminal view. */
export interface FileRunPanelProps { run: FileRun; className?: string }

export function CodeRunPanel(props: CodeRunPanelProps | FileRunPanelProps) {
  useStyleSheet('tangle-story-code', STORY_CODE_CSS);
  return 'run' in props ? <FileRunView key={props.run.id} {...props} /> : <RecordedRun {...props} />;
}
