import {
  memo,
  useId,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import type { ThemedToken } from "shiki/core";
import { Check, Copy, FileCode2 } from "lucide-react";
import { focusRing, focusRingInset } from "../lib/focus";
import { cn } from "../lib/utils";
import { SYNTAX, LANGUAGE_NAMES, PLAIN_TEXT, codeBlockGrammar, createCodeTokenizer, tokenStyle, codePreStyle, codeTextStyle, codePresentation, createCopyFeedback, copyState, bindCodeTabs, apiMetadataText, type CopyFeedback, type CodeExample, type ApiMetadata } from "../lib/code-presentation";
export { codeBlockGrammar } from "../lib/code-presentation";


export interface CodeBlockProps extends HTMLAttributes<HTMLDivElement> {
  code: string;
  examples?: readonly CodeExample[];
  metadata?: ApiMetadata;
  language?: string;
  /**
   * Header text. Defaults to the language's name. Set this when the display
   * name differs from the language id, e.g. a file extension ("BASHRC").
   */
  label?: string;
  /** The file the code belongs to, shown in the header with the language. */
  filename?: string;
  showLineNumbers?: boolean;
  /** One-based line to mark and reveal inside the code pane. Use --code-max-height to bound a long file. */
  highlightLine?: number;
  /** Force light (true) or dark (false); omitted inherits the nearest theme. */
  light?: boolean;
  children?: ReactNode;
}

const CodeLine = memo(function CodeLine({ line, number, last, current }: {
  line: ThemedToken[] | string;
  number?: number;
  last: boolean;
  current: boolean;
}) {
  return (
    <span aria-current={current ? "location" : undefined} style={current ? {
      backgroundColor: "color-mix(in srgb, var(--accent-text, currentColor) 16%, transparent)",
      boxShadow: "inset 3px 0 var(--accent-text, currentColor)",
      paddingBlock: "0.12em",
    } : undefined}>
      {number !== undefined && (
        <span aria-hidden="true" data-line-number className="inline-block select-none pr-4 text-right"
          style={{ color: SYNTAX.comment, minWidth: "2.5em" }}>{number}</span>
      )}
      {typeof line === "string" ? line : line.map((token, index) => (
        <span key={index} style={tokenStyle(token)}>{token.content}</span>
      ))}
      {!last && "\n"}
    </span>
  );
});

/**
 * Code with Shiki highlighting in Brand's syntax colors. It renders readable
 * plain code first (and on the server), then highlights once its grammar loads.
 */
export const CodeBlock = memo(
  ({ code: defaultCode, language: defaultLanguage, label, filename: defaultFilename, examples, metadata, showLineNumbers = false, highlightLine, light, className, children, ...props }: CodeBlockProps) => {
    const pane = useRef<HTMLPreElement>(null);
    const [selected,setSelected]=useState(0);
    const tabId=useId(),tabList=useRef<HTMLDivElement>(null);
    const selectedIndex=Math.min(selected,Math.max(0,(examples?.length??1)-1));
    const example=examples?.[selectedIndex];
    const code=example?.code??defaultCode,language=example?.language??defaultLanguage,filename=example?.filename??defaultFilename;
    useEffect(()=>{if(tabList.current)return bindCodeTabs(tabList.current,setSelected);},[examples?.length]);
    const grammar = codeBlockGrammar(language);
    const [highlighted, setHighlighted] = useState<{ code: string; grammar: string; lines: ThemedToken[][] } | null>(null);
    const [tokenize] = useState(createCodeTokenizer);
    useEffect(() => {
      if (!grammar) return;
      const controller = new AbortController();
      void tokenize(code, grammar, controller.signal).then((lines) => {
        if (lines && !controller.signal.aborted) setHighlighted({ code, grammar, lines });
      }).catch(() => {
        // A failed chunk leaves the code readable; a later mount can retry.
      });
      return () => controller.abort();
    }, [code, grammar, tokenize]);

    // A plain-text fence names no language worth showing; it keeps its copy control.
    const languageName = grammar ? LANGUAGE_NAMES[grammar] : PLAIN_TEXT.has(language?.toLowerCase() ?? "") ? undefined : language;
    const headerLabel = label ?? (filename ? undefined : languageName);
    // The selected tab names the example. Repeating its language between
    // metadata and Copy moves the action each time the language changes.
    const tabNamesExample = metadata && (examples?.length ?? 0) > 1 && label == null;
    const hasHeader = Boolean(filename || headerLabel || metadata || examples?.length);
    const mode = light === undefined ? {} : { "data-theme": light ? "light" : "dark" };
    const isHighlighted = highlighted?.grammar === grammar && highlighted?.code === code;
    let lines: Array<ThemedToken[] | string> | undefined;
    if (highlighted && isHighlighted) {
      lines = highlighted.lines;
    } else if (highlighted && highlighted.grammar === grammar && code.startsWith(highlighted.code) && highlighted.lines.length > 1) {
      // Keep completed rows mounted and colored while the new tail waits for
      // its grammar. A replacement or language switch shows its own text.
      const offset = highlighted.code.lastIndexOf("\n") + 1;
      lines = [...highlighted.lines.slice(0, -1), ...code.slice(offset).split(/\r?\n/)];
    } else if (showLineNumbers || highlightLine !== undefined) {
      lines = code.split(/\r?\n/);
    }
    const regionName = filename ?? headerLabel;
    // Center only inside this pane. Opening a reference must leave the page and keyboard focus alone.
    const revealed = highlightLine !== undefined && Number.isInteger(highlightLine) && highlightLine > 0
      && lines && highlightLine <= lines.length ? highlightLine : undefined;
    useEffect(() => {
      const pre = pane.current;
      const row = revealed && pre?.querySelector<HTMLElement>('[aria-current="location"]');
      if (!pre || !row) return;
      // The positioned pane is the row's offset parent. Stay in its layout
      // coordinates so neither dialog scale nor rounding accumulates by line.
      pre.scrollTop = row.offsetTop + (row.offsetHeight - pre.clientHeight) / 2;
      pre.scrollLeft = 0;
    }, [revealed, selectedIndex]);

    return (
      <div
        className={cn(codePresentation.root, className)}
        data-highlighted={isHighlighted ? "true" : undefined}
        {...props}
        {...mode}
      >
        {hasHeader && (
          <div className={codePresentation.header}>
            {metadata && <span className="tangle-api-meta">{apiMetadataText(metadata)}</span>}
            {filename ? (
              <span className="flex min-w-0 items-center gap-2">
                <FileCode2 aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate font-mono font-medium text-foreground" title={filename}>{filename}</span>
                {languageName && <span className="shrink-0 text-muted-foreground">{languageName}</span>}
              </span>
            ) : !tabNamesExample && (
              <span className="font-medium text-muted-foreground">{headerLabel}</span>
            )}
            {children}
            {examples?.length ? <CopyButton text={code}/> : null}
          </div>
        )}
        {!hasHeader && children && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            {children}
          </div>
        )}
        {examples && examples.length > 1 && <div role="tablist" aria-label="Code examples" ref={tabList} className={codePresentation.tabs}>
          {examples.map((item,index)=><button key={index} id={`${tabId}-tab-${index}`} type="button" role="tab" className={codePresentation.tab} data-state={index===selectedIndex?"active":"inactive"} aria-selected={index===selectedIndex} tabIndex={index===selectedIndex?0:-1} aria-controls={`${tabId}-panel`}>{item.label}</button>)}
        </div>}
        <div id={`${tabId}-panel`} role={examples && examples.length > 1 ? "tabpanel" : undefined} aria-labelledby={examples && examples.length > 1 ? `${tabId}-tab-${selectedIndex}` : undefined}>
        {/* A long line scrolls the block sideways, which a keyboard reaches only
            if the block takes focus; a label on a bare <pre> is prohibited ARIA,
            so the block is a named region. Inset: the rounded card clips an outer ring. */}
        <pre
          ref={pane}
          tabIndex={0}
          role="region"
          aria-label={regionName ? `${regionName} code` : "Code"}
          className={focusRingInset}
          style={revealed ? { ...codePreStyle, position: "relative" } : codePreStyle}
        >
          <code style={codeTextStyle}>
            {lines ? lines.map((line, index) => (
              <CodeLine key={index} line={line} current={index + 1 === revealed} number={showLineNumbers ? index + 1 : undefined} last={index === lines.length - 1} />
            )) : code}
          </code>
        </pre>
        </div>
      </div>
    );
  },
);
CodeBlock.displayName = "CodeBlock";

export interface CopyButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>,"children"> {
  text:string;
  /** Supply for a visible action label; omitted preserves the icon-only control. */
  label?:string;
  copiedLabel?:string;
  failedLabel?:string;
}
const idleCopy: CopyFeedback = { copied: false, status: "", pending: false };

/** Copy-to-clipboard button for use inside CodeBlock or other exact-text actions. */
export const CopyButton = memo(({ text, label: actionLabel, copiedLabel="Copied", failedLabel="Copy failed", className, onClick, ...props }: CopyButtonProps) => {
  // Keep the same button and single-write lock when a tab or streamed value
  // changes. Returning to an earlier value must not revive its checkmark.
  const revision = useMemo(() => Symbol(), [text]);
  const [requested, setRequested] = useState<symbol>();
  const [result, setFeedback] = useState(idleCopy);
  const previous = result.pending && requested !== revision;
  const state = requested === revision || previous ? result : idleCopy;
  const {copied, pending, loading, longRunning} = state;
  const status = previous
    ? longRunning ? "Previous text · " + state.status : "Copying previous text"
    : state.status;
  const button=useRef<HTMLButtonElement>(null);
  const feedback=useRef<ReturnType<typeof createCopyFeedback>|null>(null);
  useEffect(()=>{const controller=createCopyFeedback(setFeedback,undefined,button.current??undefined);feedback.current=controller;return()=>controller.dispose();},[]);
  const handleCopy = (event: MouseEvent<HTMLButtonElement>) => {
    if (pending || props["aria-disabled"] === true || props["aria-disabled"] === "true") return;
    onClick?.(event);
    if (event.defaultPrevented || !feedback.current) return;
    setRequested(revision);
    void feedback.current.copy(text);
  };

  const label = previous ? "Copying previous text" : copied ? copiedLabel :
    actionLabel && status === "Copy failed" ? failedLabel : actionLabel ?? "Copy to clipboard";
  return (
    <>
      <button
        {...props}
        ref={button}
        data-copy-loading={!!loading}
        data-copy-state={previous ? "idle" : copyState(state)}
        type="button"
        onClick={handleCopy}
        className={cn(
          codePresentation.copy,
          // The header's type, not the code font the block sets.
          actionLabel && "gap-2 px-3 font-sans text-sm",
          focusRing,
          className,
        )}
        aria-label={previous ? label : pending ? "Copying to clipboard" : copied ? copiedLabel : props["aria-label"] ?? label}
        aria-busy={pending||props["aria-busy"]}
        aria-disabled={pending||props["aria-disabled"]}
        title={copied || pending || status ? label : props.title ?? label}
      >
        {copied ? (
          <Check aria-hidden="true" className="w-3.5 h-3.5 text-[var(--surface-success-text)]" />
        ) : (
          <Copy aria-hidden="true" className="w-3.5 h-3.5 text-muted-foreground" />
        )}
        {actionLabel && <span>{label}</span>}
      </button>
      {/* Announce the result; the icon swap alone is silent to screen readers. */}
      <span className={codePresentation.copyStatus} data-copy-long-work={!!longRunning} role="status" aria-live="polite">
        {status}
      </span>
    </>
  );
});
CopyButton.displayName = "CopyButton";
