import { tokenMilliseconds } from "../utils/token-milliseconds";
import { writeClipboard } from "../utils/copy-text";
import { tabsPresentation } from "../presentation";
import type { GrammarState, HighlighterCore, LanguageRegistration, ThemedToken } from "shiki/core";
// Leave variables unresolved: the browser resolves them on each token span,
// including nested themes, inline overrides and CSS/media changes. No document
// sampling, observers, layout reads or React re-render are needed to recolor code.
export const SYNTAX = {
  comment: "var(--syntax-comment, currentColor)",
  keyword: "var(--syntax-keyword, currentColor)",
  string: "var(--syntax-string, currentColor)",
  function: "var(--syntax-function, currentColor)",
  number: "var(--syntax-number, currentColor)",
  variable: "var(--syntax-variable, currentColor)",
  foreground: "var(--syntax-foreground, currentColor)",
} as const;

const SHIKI_THEME = "tangle-syntax";
// Shiki's CSS-variables theme names token roles; each maps onto a Brand syntax token.
const BRAND_COLOR_FOR_SHIKI: Record<string, string> = {
  "var(--shiki-foreground)": SYNTAX.foreground,
  "var(--shiki-token-comment)": SYNTAX.comment,
  "var(--shiki-token-keyword)": SYNTAX.keyword,
  "var(--shiki-token-string)": SYNTAX.string,
  "var(--shiki-token-string-expression)": SYNTAX.string,
  "var(--shiki-token-function)": SYNTAX.function,
  "var(--shiki-token-constant)": SYNTAX.number,
  "var(--shiki-token-link)": SYNTAX.number,
  "var(--shiki-token-parameter)": SYNTAX.variable,
  "var(--shiki-token-punctuation)": SYNTAX.foreground,
};

type GrammarModule = { default: LanguageRegistration[] };
const GRAMMARS: Record<string, () => Promise<GrammarModule>> = {
  typescript: () => import("shiki/langs/typescript.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsonc: () => import("shiki/langs/jsonc.mjs"),
  bash: () => import("shiki/langs/bash.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  scss: () => import("shiki/langs/scss.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  mdx: () => import("shiki/langs/mdx.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  go: () => import("shiki/langs/go.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  lean: () => import("shiki/langs/lean.mjs"),
  solidity: () => import("shiki/langs/solidity.mjs"),
  ruby: () => import("shiki/langs/ruby.mjs"),
  java: () => import("shiki/langs/java.mjs"),
  kotlin: () => import("shiki/langs/kotlin.mjs"),
  swift: () => import("shiki/langs/swift.mjs"),
  php: () => import("shiki/langs/php.mjs"),
  c: () => import("shiki/langs/c.mjs"),
  cpp: () => import("shiki/langs/cpp.mjs"),
  csharp: () => import("shiki/langs/csharp.mjs"),
  graphql: () => import("shiki/langs/graphql.mjs"),
  xml: () => import("shiki/langs/xml.mjs"),
  dockerfile: () => import("shiki/langs/dockerfile.mjs"),
};

const LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript", mts: "typescript", cts: "typescript", js: "javascript", mjs: "javascript",
  cjs: "javascript", node: "javascript", sh: "bash", shell: "bash", zsh: "bash", console: "bash",
  shellscript: "bash", py: "python", python3: "python", yml: "yaml", md: "markdown", rs: "rust", lean4: "lean",
  sol: "solidity", rb: "ruby", kt: "kotlin", cs: "csharp", "c#": "csharp", "c++": "cpp",
  gql: "graphql", svg: "xml", docker: "dockerfile", patch: "diff", htm: "html",
};

export const LANGUAGE_NAMES: Record<string, string> = {
  typescript: "TypeScript", tsx: "TSX", javascript: "JavaScript", jsx: "JSX", json: "JSON",
  jsonc: "JSONC", bash: "Bash", python: "Python", html: "HTML", css: "CSS", scss: "SCSS",
  markdown: "Markdown", mdx: "MDX", yaml: "YAML", toml: "TOML", sql: "SQL", diff: "Diff",
  go: "Go", rust: "Rust", lean: "Lean", solidity: "Solidity", ruby: "Ruby", java: "Java", kotlin: "Kotlin",
  swift: "Swift", php: "PHP", c: "C", cpp: "C++", csharp: "C#", graphql: "GraphQL", xml: "XML",
  dockerfile: "Dockerfile",
};

/** The Shiki grammar for a fence language, or undefined for plain text. */
export const PLAIN_TEXT = new Set(["text", "txt", "plain", "plaintext"]);

export function codeBlockGrammar(language: string | undefined): string | undefined {
  if (!language) return undefined;
  const id = language.toLowerCase();
  const resolved = LANGUAGE_ALIASES[id] ?? id;
  return GRAMMARS[resolved] ? resolved : undefined;
}

let highlighterPromise: Promise<HighlighterCore> | undefined;
const grammarLoads = new Map<string, Promise<void>>();

function loadHighlighter(): Promise<HighlighterCore> {
  // The JavaScript regex engine needs no WebAssembly, so it runs under a strict CSP.
  return highlighterPromise ??= Promise.all([import("shiki/core"), import("shiki/engine/javascript")])
    .then(([core, engine]) => core.createHighlighterCore({
      themes: [core.createCssVariablesTheme({ name: SHIKI_THEME, variablePrefix: "--shiki-", fontStyle: true })],
      langs: [],
      engine: engine.createJavaScriptRegexEngine(),
    }))
    .catch((error: unknown) => {
      highlighterPromise = undefined;
      throw error;
    });
}

async function loadGrammar(grammar: string) {
  const highlighter = await loadHighlighter();
  let load = grammarLoads.get(grammar);
  if (!load) {
    load = GRAMMARS[grammar]!().then((module) => highlighter.loadLanguage(module.default));
    load.catch(() => grammarLoads.delete(grammar));
    grammarLoads.set(grammar, load);
  }
  await load;
  return highlighter;
}

export async function tokenize(code: string, grammar: string): Promise<ThemedToken[][]> {
  const highlighter = await loadGrammar(grammar);
  return highlighter.codeToTokensBase(code, { lang: grammar, theme: SHIKI_THEME });
}

/** A growing code block resumes the TextMate grammar after its last complete line. */
export function createCodeTokenizer() {
  let last: { code: string; grammar: string } | undefined;
  let offset = 0;
  let lines: ThemedToken[][] = [];
  let state: GrammarState | undefined;

  return async (code: string, grammar: string, signal: AbortSignal) => {
    const highlighter = await loadGrammar(grammar);
    if (signal.aborted) return;
    const options = { lang: grammar, theme: SHIKI_THEME };
    const appended = last?.grammar === grammar && code.length > last.code.length && code.startsWith(last.code);
    last = { code, grammar };

    // A static example needs one ordinary render. An edit, language change
    // or replacement starts a new stream without inheriting its grammar stack.
    if (!appended) {
      offset = 0;
      lines = [];
      state = undefined;
      return highlighter.codeToTokensBase(code, options);
    }
    const end = code.lastIndexOf("\n") + 1;
    if (end > offset) {
      const complete = code.slice(offset, end - 1).replace(/\r$/, "");
      const addition = highlighter.codeToTokensBase(complete, { ...options, grammarState: state });
      state = highlighter.getLastGrammarState(addition);
      // Some grammars cannot supply a reusable state.
      if (!state) {
        offset = 0;
        lines = [];
        return highlighter.codeToTokensBase(code, options);
      }
      lines = lines.concat(addition);
      offset = end;
    }
    return lines.concat(highlighter.codeToTokensBase(code.slice(end), { ...options, grammarState: state }));
  };
}

export function tokenStyle(token: ThemedToken): TokenStyle | undefined {
  const color = token.color ? BRAND_COLOR_FOR_SHIKI[token.color] ?? SYNTAX.foreground : undefined;
  const style = token.fontStyle ?? 0;
  if (!color && !style) return undefined;
  return {
    ...(color ? { color } : {}),
    ...(style & 1 ? { fontStyle: "italic" } : {}),
    ...(style & 2 ? { fontWeight: "bold" } : {}),
    ...(style & 4 ? { textDecoration: "underline" } : {}),
  };
}

export interface TokenStyle {color?: string; fontStyle?: "italic"; fontWeight?: "bold"; textDecoration?: "underline";}
export const codePreStyle = {
  margin: 0, padding: "var(--code-padding-y, 1rem) var(--code-padding-x, 1rem)",
  background: "transparent", color: SYNTAX.foreground, fontSize: "max(var(--code-font-size, .9375rem), calc(var(--transcript-font-size, 1rem) * .9375))",
  lineHeight: "var(--code-line-height, 1.6)", overflowX: "auto", maxHeight: "var(--code-max-height, none)",
} as const;
export const codeTextStyle = {fontFamily: "var(--font-mono, 'JetBrains Mono', ui-monospace, monospace)",whiteSpace:"pre"} as const;
export const codePresentation = {
  tabs: `tangle-code-tabs ${tabsPresentation.list.underline}`,
  tab: tabsPresentation.trigger.underline,
  root: "tangle-code-block group relative min-w-0 overflow-hidden rounded-[18px] border font-mono bg-card border-border",
  header: "tangle-code-tools flex min-w-0 items-center gap-2 font-sans text-sm",
  /** Beside `header` when the block has no file name and no marked line: with a mouse the tools then stand on the corner. */
  corner: "tangle-code-corner",
  copy: "flex items-center justify-center min-w-8 min-h-8 pointer-coarse:min-w-11 pointer-coarse:min-h-11 rounded-md bg-muted border border-border hover:border-[var(--border-strong)] transition-colors data-[copy-loading=true]:after:content-['…'] data-[copy-loading=true]:gap-1",
  copyStatus: "sr-only data-[copy-long-work=true]:not-sr-only data-[copy-long-work=true]:text-[length:calc(15px*var(--sheet-type,1))] data-[copy-long-work=true]:text-muted-foreground",
};
/** Class names for code surfaces, drawn by @tangle-network/ui/styles/presentation.css from Brand --code-* roles. */
export const codeSurfacePresentation = {
  commandRow: "tangle-command-row", prompt: "tangle-command-prompt", command: "tangle-command-text",
  copy: "tangle-copy", copyFace: "tangle-copy-face", terminal: "tangle-terminal", output: "tangle-terminal-output",
  dim: "tangle-terminal-dim", inline: "tangle-inline-code", codeRoles: "tangle-code-roles",
} as const;
export interface CodeExample {label:string;code:string;language?:string;filename?:string;}
export interface ApiMetadata {kind:"request"|"response"|"error";method?:string;status?:number;contentType?:string;}
export const apiMetadataText = (meta:ApiMetadata) => [meta.kind,meta.method,meta.status,meta.contentType].filter(v=>v!==undefined).join(" · ");

/** Same lazy grammar/token model for React, Hono SSR and static renderers. */
export async function highlightCode(code:string,language?:string) {
 const grammar=codeBlockGrammar(language);
 if(!grammar)return code.split("\n").map(content=>[{content,style:undefined as TokenStyle|undefined}]);
 return (await tokenize(code,grammar)).map(line=>line.map(token=>({content:token.content,style:tokenStyle(token)})));
}
// The package's one clipboard writer lives in utils/copy-text; this module re-exports it.
export { writeClipboard };
const COPY_FEEDBACK_MS=2000;
export interface InteractionBudgets { feedback?:number; pending?:number; longWork?:number; mutation?:number; }
/** Resolve scoped Brand times, including calc(), without duplicating token values. */
export function interactionBudgets(scope:HTMLElement):InteractionBudgets {
 const read=(role:string)=>tokenMilliseconds(`--interaction-${role}`,scope);
 return scope.ownerDocument.defaultView?{feedback:read("feedback-budget"),pending:read("pending-delay"),longWork:read("long-work-delay"),mutation:read("mutation-budget")} : {};
}
export interface CopyFeedback {
 copied:boolean;status:string;pending:boolean;loading?:boolean;longRunning?:boolean;elapsedMs?:number;
 measurement?:{elapsedMs:number;feedbackMs:number;budgets:InteractionBudgets;mutationBudgetExceeded:boolean|undefined};
}
/** Owns one accepted write, scoped delays and cleanup for both renderers. */
export function createCopyFeedback(change:(state:CopyFeedback)=>void,write:(text:string)=>Promise<void>=writeClipboard,scope?:HTMLElement) {
 let disposed=false,pending=false,timer:ReturnType<typeof setTimeout>|undefined;
 let delays:Array<ReturnType<typeof setTimeout>>=[],elapsed:ReturnType<typeof setInterval>|undefined;
 const clearPending=()=>{for(const delay of delays)clearTimeout(delay);delays=[];if(elapsed)clearInterval(elapsed);elapsed=undefined;};
 return {
  async copy(text:string) {
   if(disposed||pending)return;
   const started=performance.now(),budgets=scope?interactionBudgets(scope):{};
   pending=true;if(timer)clearTimeout(timer);
   let loading=budgets.pending===undefined,longRunning=false;
   const announce=()=>{
    const elapsedMs=performance.now()-started;
    change({copied:false,pending:true,loading,longRunning,elapsedMs,status:longRunning
     ?`Copying · ${Math.floor(elapsedMs/1000)}s elapsed. Time remaining unknown. Cannot cancel this clipboard write; waiting for confirmation.`
     :"Copying to clipboard"});
   };
   announce();const feedbackMs=performance.now()-started;
   if(budgets.pending!==undefined)delays.push(setTimeout(()=>{loading=true;announce();},budgets.pending));
   if(budgets.longWork!==undefined)delays.push(setTimeout(()=>{longRunning=true;announce();elapsed=setInterval(announce,1000);},budgets.longWork));
   let copied:boolean;
   try {await write(text);copied=true;}
   catch {copied=false;}
   pending=false;clearPending();if(disposed)return;
   const elapsedMs=performance.now()-started;
   change({copied,status:copied?"Copied to clipboard":"Copy failed",pending:false,measurement:{elapsedMs,feedbackMs,budgets,
    mutationBudgetExceeded:budgets.mutation===undefined?undefined:elapsedMs>budgets.mutation}});
   timer=setTimeout(()=>{if(!disposed)change({copied:false,status:"",pending:false});},COPY_FEEDBACK_MS);
  },
  dispose(){disposed=true;clearPending();if(timer)clearTimeout(timer);},
 };
}
/** The visible Copy state the shared stylesheet draws: "Copied" and a tick on done, no width change. */
export type CopyState="idle"|"done"|"failed";
export const copyState=(state:CopyFeedback):CopyState=>state.pending?"idle":state.copied?"done":state.status?"failed":"idle";
export function bindCopyButton(button:HTMLButtonElement,status:HTMLElement,text:()=>string) {
 const previous={label:button.getAttribute("aria-label"),status:status.textContent,disabled:button.getAttribute("aria-disabled"),busy:button.getAttribute("aria-busy"),loading:button.getAttribute("data-copy-loading"),long:status.getAttribute("data-copy-long-work"),state:button.getAttribute("data-copy-state")};
 const restore=(element:HTMLElement,name:string,value:string|null)=>{if(value===null)element.removeAttribute(name);else element.setAttribute(name,value);};
 const feedback=createCopyFeedback(state=>{
  status.textContent=state.status;status.setAttribute("data-copy-long-work",String(!!state.longRunning));
  button.setAttribute("data-copy-loading",String(!!state.loading));
  button.setAttribute("data-copy-state",copyState(state));
  // Idle keeps the caller's name for what is copied ("Copy install command").
  button.setAttribute("aria-label",state.pending?"Copying to clipboard":state.copied?"Copied":previous.label??"Copy to clipboard");
  if(state.pending){button.setAttribute("aria-disabled","true");button.setAttribute("aria-busy","true");}
  else {restore(button,"aria-disabled",previous.disabled);restore(button,"aria-busy",previous.busy);}
 },writeClipboard,button);
 button.setAttribute("data-copy-state","idle");
 const click=()=>{if(!button.disabled&&button.getAttribute("aria-disabled")!=="true")void feedback.copy(text());};button.addEventListener("click",click);
 return ()=>{button.removeEventListener("click",click);feedback.dispose();restore(button,"aria-label",previous.label);restore(button,"data-copy-state",previous.state);status.textContent=previous.status;restore(button,"aria-disabled",previous.disabled);restore(button,"aria-busy",previous.busy);restore(button,"data-copy-loading",previous.loading);restore(status,"data-copy-long-work",previous.long);};
}
/**
 * Command row adapter: binds its Copy chip, and a click anywhere else on the row also copies
 * unless the reader has selected text in it. Copies the command only, never the "$".
 */
export function bindCommandRow(row:HTMLElement) {
 const button=row.querySelector<HTMLButtonElement>(`.${codeSurfacePresentation.copy}`),status=row.querySelector<HTMLElement>('[role="status"]');
 const command=row.querySelector<HTMLElement>(`.${codeSurfacePresentation.command}`);
 if(!button||!status||!command)return ()=>{};
 const unbind=bindCopyButton(button,status,()=>command.dataset.command??command.textContent??"");
 const click=(event:MouseEvent)=>{
  if(button.contains(event.target as Node))return;
  const selection=row.ownerDocument.getSelection();
  if(selection&&!selection.isCollapsed&&row.contains(selection.anchorNode))return;
  button.click();
 };
 row.addEventListener("click",click);
 return ()=>{row.removeEventListener("click",click);unbind();};
}
/** Native tabs adapter. The consumer owns labels, IDs and escaped panel content. */
export function bindCodeTabs(list:HTMLElement,onSelect?:(index:number)=>void) {
 const buttons=()=>[...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
 const select=(index:number,focus:boolean)=>{
  const tabs=buttons(),tab=tabs[index];if(!tab)return;
  for(const panel of new Set(tabs.map(t=>document.getElementById(t.getAttribute("aria-controls")??""))))if(panel)panel.hidden=true;
  tabs.forEach((t,i)=>{t.setAttribute("aria-selected",String(i===index));t.dataset.state=i===index?"active":"inactive";t.tabIndex=i===index?0:-1;});
  const panel=document.getElementById(tab.getAttribute("aria-controls")??"");if(panel){panel.hidden=false;panel.setAttribute("aria-labelledby",tab.id);}
  if(focus)tab.focus();onSelect?.(index);
 };
 const click=(event:MouseEvent)=>{const tab=(event.target as Element).closest('[role="tab"]');const index=buttons().findIndex(t=>t===tab);if(index>=0)select(index,false);};
 const key=(event:KeyboardEvent)=>{
  const tabs=buttons(),current=tabs.findIndex(t=>t===document.activeElement);if(current<0)return;
  const next=event.key==="Home"?0:event.key==="End"?tabs.length-1:event.key==="ArrowRight"?(current+1)%tabs.length:event.key==="ArrowLeft"?(current+tabs.length-1)%tabs.length:undefined;
  if(next!==undefined){event.preventDefault();select(next,true);}
 };
 list.addEventListener("click",click);list.addEventListener("keydown",key);
 return ()=>{list.removeEventListener("click",click);list.removeEventListener("keydown",key);};
}
export interface ApiField {name:string;type:string;description?:string;required?:boolean;children?:readonly ApiField[];}
export function schemaRows(fields:readonly ApiField[],parent="",depth=0):Array<ApiField&{path:string;depth:number}> {
 return fields.flatMap(field=>{const path=parent?`${parent}.${field.name}`:field.name;return [{...field,path,depth},...schemaRows(field.children??[],path,depth+1)];});
}
