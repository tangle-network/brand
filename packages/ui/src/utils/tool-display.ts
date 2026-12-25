import type { ToolPart } from "../types/parts";
import type { ToolDisplayMetadata } from "../types/tool-display";
import type { ToolCategory } from "../types/run";
import { integrationArtwork } from "../product-marks/integrations";

// ---------------------------------------------------------------------------
// Tool name normalisation
// ---------------------------------------------------------------------------

/** The same tool under the name another agent gives it. */
const SAME_TOOL: Readonly<Record<string, string>> = {
  exec: "shell", exec_command: "shell", run_shell_command: "shell", terminal: "shell",
  multiedit: "apply_patch", notebookedit: "apply_patch", notebook_edit: "apply_patch",
  fetch: "web_fetch", webfetch: "web_fetch", websearch: "web_search",
  spawn_agent: "task", update_plan: "todo",
  askuser: "ask_user", clarify: "ask_user", question: "ask_user",
  exitplanmode: "request_plan", exit_plan_mode: "request_plan", exitspecmode: "request_plan",
};

const bareToolName = (tool: string | undefined): string => (tool ?? "").replace(/^tool:/i, "");

/** One lower-case name for each tool, whichever agent called it. */
export function normalizeToolName(tool: string | undefined): string {
  const name = bareToolName(tool).toLowerCase();
  return Object.hasOwn(SAME_TOOL, name) ? SAME_TOOL[name] : name;
}

// ---------------------------------------------------------------------------
// Input helpers
// ---------------------------------------------------------------------------

function extractString(obj: unknown, key: string): string | undefined {
  if (
    typeof obj === "object" &&
    obj !== null &&
    key in (obj as Record<string, unknown>)
  ) {
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === "string") return val;
  }
  return undefined;
}

/** The input keys a shell tool names its command under. */
const COMMAND_KEYS = ["command", "cmd", "script", "commandLine"] as const;

/** The command a shell tool ran, from a structured input or a raw string. */
export function commandOf(input: unknown): string {
  if (typeof input === "string") return input;
  for (const key of COMMAND_KEYS) {
    const value = extractString(input, key);
    if (value) return value;
  }
  return "";
}

/** Show the script inside a single quoted shell argument, including adjacent
 *  quote fragments from escaped commands. Leave compound invocations intact. */
function shellSubject(command: string): string {
  const shell = /^(?:(?:\/usr)?\/bin\/)?(?:bash|sh|zsh|dash|ksh)[ \t]+-l?c[ \t]+/.exec(command);
  if (!shell) return command;
  const quote = /'([^']*)'|"((?:[^"\\]|\\.)*)"/sy;
  quote.lastIndex = shell[0].length;
  let script = "";
  while (quote.lastIndex < command.length) {
    const match = quote.exec(command);
    if (!match) return command;
    script += match[1] ?? match[2].replace(/\\(["\\$`])/g, "$1");
  }
  return script.trim().replace(/\r?\n.*/s, "…") || command;
}

function extractFilePath(input: unknown): string | undefined {
  return (
    extractString(input, "file_path") ??
    extractString(input, "path") ??
    extractString(input, "filePath") ??
    extractString(input, "file") ??
    extractString(input, "notebook_path")
  );
}

// ---------------------------------------------------------------------------
// Category icons (emoji shorthand used by compact views)
// ---------------------------------------------------------------------------

export const TOOL_CATEGORY_ICONS: Record<ToolCategory, string> = {
  command: "terminal",
  write: "file-plus",
  read: "file-text",
  search: "search",
  edit: "file-edit",
  task: "cpu",
  web: "globe",
  todo: "check-square",
  other: "box",
};

// ---------------------------------------------------------------------------
// Category classification
// ---------------------------------------------------------------------------

export function getToolCategory(toolName: string): ToolCategory {
  const name = normalizeToolName(toolName);
  switch (name) {
    case "bash":
    case "shell":
    case "command":
    case "execute":
      return "command";
    case "write":
    case "write_file":
    case "create_file":
      return "write";
    case "read":
    case "read_file":
    case "cat":
      return "read";
    case "grep":
    case "search":
    case "rg":
      return "search";
    case "edit":
    case "patch":
    case "apply_patch":
    case "sed":
      return "edit";
    case "glob":
    case "find":
    case "ls":
      return "search";
    case "web_search":
    case "web_fetch":
      return "web";
    case "task":
    case "agent":
    case "spawn":
      return "task";
    case "todo":
    case "todo_write":
    case "todowrite":
      return "todo";
    default:
      return "other";
  }
}

// ---------------------------------------------------------------------------
// Desktop steps
// ---------------------------------------------------------------------------

/** A sandbox's desktop tools, under each agent's spelling of their server. */
const DESKTOP_TOOL = /^(?:mcp__)?tangle[-_]sandbox(?:__|[_./:])(\w+)$/;

export const isDesktopTool = (tool: string): boolean => DESKTOP_TOOL.test(normalizeToolName(tool));

/** What the call says while it runs, and once it is done. */
type StepWords = readonly [doing: string, done: string];

const DESKTOP_STEPS: Record<string, StepWords> = {
  computer_use: ["Using the desktop", "Used the desktop"],
  open_url: ["Opening", "Opened"],
  read_screen: ["Reading the screen", "Read the screen"],
  click_element: ["Clicking", "Clicked"],
  type_into_element: ["Typing", "Typed"],
  wait_until_stable: ["Waiting for the screen", "Waited for the screen"],
  list_windows: ["Looking at the windows", "Looked at the windows"],
  focus_window: ["Switching windows", "Switched windows"],
  move_resize_window: ["Moving a window", "Moved a window"],
  close_window: ["Closing a window", "Closed a window"],
  hand_over: ["Handing over", "Handed over"],
};

/** The actions of `computer_use`, which works by position on the screen. */
const POINTER_STEPS: Record<string, StepWords> = {
  screenshot: ["Looking at the screen", "Looked at the screen"],
  zoom: ["Looking closer", "Looked closer"],
  left_click: ["Clicking", "Clicked"],
  right_click: ["Right-clicking", "Right-clicked"],
  middle_click: ["Middle-clicking", "Middle-clicked"],
  double_click: ["Double-clicking", "Double-clicked"],
  triple_click: ["Triple-clicking", "Triple-clicked"],
  left_click_drag: ["Dragging", "Dragged"],
  mouse_move: ["Moving the pointer", "Moved the pointer"],
  cursor_position: ["Finding the pointer", "Found the pointer"],
  type: ["Typing", "Typed"],
  key: ["Pressing", "Pressed"],
  hold_key: ["Holding", "Held"],
  scroll: ["Scrolling", "Scrolled"],
  wait: ["Waiting", "Waited"],
};

function outputText(output: unknown): string {
  if (typeof output === "string") return output;
  const content = Array.isArray(output) ? output : (output as { content?: unknown } | null)?.content;
  return Array.isArray(content) ? content.map((block) => extractString(block, "text") ?? "").join("\n") : "";
}

/** The element a finished call answers with: `clicked e12 (button "Sign in")`. */
function elementName(output: unknown): string | undefined {
  const name = /^(?:clicked|typed into) \S+ \([^"\n]*"(.+)"\)/.exec(outputText(output))?.[1];
  return name && truncateCommand(name);
}

/** Several clicks and fields in one call, and how many of them it got to. */
function severalSteps(done: boolean, input: unknown, output: unknown): string {
  const steps = (input as { steps?: { text?: string }[] } | null)?.steps ?? [];
  const fields = steps.length > 0 && steps.every((step) => step.text !== undefined);
  const stopped = /^did (\d+) of \d+ steps/.exec(outputText(output))?.[1];
  const many = (word: string) => (steps.length === 1 ? `1 ${word}` : `${stopped ? `${stopped} of ` : ""}${steps.length} ${word}s`);
  if (fields) return `${done ? "Filled in" : "Filling in"} ${many("field")}`;
  return `${done ? "Did" : "Doing"} ${many("step")}`;
}

/** A desktop step in words. What was typed stays out: it can be a password. */
function desktopStep(tool: string, { status, input, output }: ToolPart["state"]): ToolDisplayMetadata | undefined {
  if (tool === "do_steps") return { title: severalSteps(status === "completed", input, output) };
  const action = extractString(input, "action") ?? "";
  const words = (tool === "computer_use" && POINTER_STEPS[action]) || DESKTOP_STEPS[tool];
  if (!words) return undefined;
  const title = words[status === "completed" ? 1 : 0];
  if (tool === "open_url") return { title, description: extractString(input, "url") };
  const subject =
    action === "key" || action === "hold_key"
      ? extractString(input, "text")
      : action === "scroll"
        ? extractString(input, "scroll_direction")
        : elementName(output);
  if (!subject) return { title };
  return { title: tool === "type_into_element" ? `${title} into ${subject}` : `${title} ${subject}` };
}

// ---------------------------------------------------------------------------
// What an agent puts to the person
// ---------------------------------------------------------------------------

/** The question and plan tools, bare or under a server's name. */
const PERSON_TOOL = /(?:^|[_./:-])(ask_?user(?:_?question)?|request_plan)$/;

/** A question or a plan put to the person. An MCP server's name is not theirs to read. */
function personStep(tool: string, { status, input }: ToolPart["state"]): ToolDisplayMetadata {
  const done = status === "completed";
  if (tool === "request_plan") return { title: done ? "Proposed a plan" : "Proposing a plan" };
  const [first] = (input as { questions?: unknown[] } | null | undefined)?.questions ?? [];
  const question = extractString(first, "question") ?? extractString(input, "question");
  return { title: done ? "Asked" : "Asking", description: question && truncateCommand(question) };
}

// ---------------------------------------------------------------------------
// An agent's own tools whose name is not a plain verb
// ---------------------------------------------------------------------------

/** The words, and the input keys that name what the call was about. */
const AGENT_STEPS: Record<string, readonly [words: StepWords, ...subject: string[]]> = {
  web_fetch: [["Reading a web page", "Read a web page"], "url"],
  codesearch: [["Searching for code", "Searched for code"], "query"],
  skill: [["Using a skill", "Used a skill"], "name", "skill"],
  toolsearch: [["Looking for tools", "Looked for tools"], "query"],
  view_image: [["Looking at a picture", "Looked at a picture"], "path"],
  wait_agent: [["Waiting for an agent", "Waited for an agent"]],
  close_agent: [["Closing an agent", "Closed an agent"]],
  send_input: [["Messaging an agent", "Messaged an agent"], "prompt", "message"],
};

function agentStep(name: string, { status, input }: ToolPart["state"]): ToolDisplayMetadata | undefined {
  if (!Object.hasOwn(AGENT_STEPS, name)) return undefined;
  const [words, ...keys] = AGENT_STEPS[name];
  const subject = keys.map((key) => extractString(input, key)).find(Boolean);
  return { title: words[status === "completed" ? 1 : 0], description: subject && truncateCommand(subject) };
}

/** The files a patch changed: Codex lists them, OpenCode's are in the patch. */
function patchedFiles(input: unknown): string | undefined {
  const { changes } = (input ?? {}) as { changes?: unknown };
  const files = Array.isArray(changes)
    ? changes.flatMap((change) => extractString(change, "path") ?? [])
    : [...(extractString(input, "patchText") ?? "").matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)].map(([, file]) => file);
  return files.length > 1 ? `${files[0]} and ${files.length - 1} more` : files[0];
}

// ---------------------------------------------------------------------------
// Tools this list does not know
// ---------------------------------------------------------------------------

const ACRONYMS = new Set(["ai", "api", "id", "pdf", "pr", "sql", "ui", "url"]);

/** `issues_listComments` as "issues list comments". */
function toolWords(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => (ACRONYMS.has(word.toLowerCase()) || /^[A-Z0-9]{2,}$/.test(word) ? word.toUpperCase() : word.toLowerCase()));
}

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

const VERBS = new Set(("add append archive cancel close copy create delete download edit fetch find get insert invite list merge "
  + "move read remove rename search send update upload write").split(" "));
/** Verbs that are as often the thing itself, so they show an action without being moved. */
const VERBS_OR_NOUNS = new Set("check comment open post reply run share submit".split(" "));

/** A connected app's tool as the hub names it: `github-1a2b3c4d-tools_github_issues_create`. */
const HUB_TOOL = /^(?:mcp__)?([a-z0-9-]+?)-[a-z0-9]{1,8}-[a-z0-9_-]+?_{1,2}\1_(.+)$/i;

/** The app the first words name, and the words after it. */
function leadingApp(words: string[]) {
  for (const length of [3, 2, 1]) {
    const id = words.slice(0, length).join("-").toLowerCase();
    const { mark } = integrationArtwork(id);
    // An alias such as "messages" is an ordinary word here.
    if (mark && mark.id.replaceAll("-", "") === id.replaceAll("-", "")) return { mark, rest: words.slice(length) };
  }
  return undefined;
}

/** An app's action: the app by name and logo, then the action in words. */
function appStep(tool: string): Pick<ToolDisplayMetadata, "title" | "app"> | undefined {
  const [, provider, hubAction] = HUB_TOOL.exec(tool) ?? [];
  const [, server, serverAction] = /^mcp__(?:claude_ai_)?(.+?)__(.+)$/.exec(tool) ?? [];
  const named = provider ? undefined : leadingApp(toolWords(server ?? tool));
  // A server named for the app says enough. A bare name such as "linear_regression" needs a verb to be the app's.
  if (!provider && (!named || (server && named.rest.length))) return undefined;
  let action = hubAction ? toolWords(hubAction) : serverAction ? toolWords(serverAction) : named!.rest;
  const again = leadingApp(action);
  if (named && again?.mark === named.mark) action = again.rest;
  if (!action.length) return undefined;
  if (!provider && !server && !action.some((word) => VERBS.has(word) || VERBS_OR_NOUNS.has(word))) return undefined;
  // The hub puts the verb last: "issues create".
  if (VERBS.has(action[action.length - 1]) && !VERBS.has(action[0])) action = [action[action.length - 1], ...action.slice(0, -1)];
  const label = named?.mark.label ?? integrationArtwork(provider).mark?.label ?? toolWords(provider).map(capital).join(" ");
  return { title: `${label}: ${action.join(" ")}`, app: named?.mark.id ?? provider.toLowerCase() };
}

/** A name nobody gave words to, split into its own. An MCP server's name is left to the details. */
function unknownTitle(tool: string): string {
  const [first, ...rest] = toolWords(tool.replace(/^mcp__.+?__(?=.)/, ""));
  return first ? [capital(first), ...rest].join(" ") : "Tool";
}

// ---------------------------------------------------------------------------
// Main metadata resolver
// ---------------------------------------------------------------------------

/**
 * Title is the bare verb ("Read", "Edit", "Shell"); the path, command, pattern
 * or query lives in `description` only, so a row prints its subject once.
 * `targetPath` / `commandSnippet` carry the untruncated value for consumers
 * that need it (diff headers, expanded detail).
 */
export function getToolDisplayMetadata(part: ToolPart): ToolDisplayMetadata {
  const name = normalizeToolName(part.tool);
  const input = part.state.status !== "pending" ? part.state.input : undefined;
  const filePath = extractFilePath(input);
  const command = commandOf(input) || undefined;

  const desktopTool = DESKTOP_TOOL.exec(name)?.[1];
  const step = desktopTool && desktopStep(desktopTool, part.state);
  if (step) return step;

  const personTool = PERSON_TOOL.exec(name)?.[1];
  if (personTool) return personStep(personTool, part.state);

  const own = agentStep(name, part.state);
  if (own) return name === "web_fetch" ? { ...own, displayVariant: "web-search" } : own;

  switch (name) {
    case "bash":
    case "shell":
    case "command":
    case "execute":
      return {
        title: "Shell",
        description: command ? truncateCommand(shellSubject(command)) : undefined,
        displayVariant: "command",
        commandSnippet: command,
      };

    case "write":
    case "write_file":
    case "create_file":
      return {
        title: "Write",
        description: filePath,
        displayVariant: "write-file",
        targetPath: filePath,
      };

    case "edit":
    case "patch":
      return {
        title: "Edit",
        description: filePath,
        hasDiffOutput: true,
        diffFilePath: filePath,
        displayVariant: "diff",
        targetPath: filePath,
      };

    case "apply_patch":
      return { title: "Edit", description: filePath ?? patchedFiles(input) };

    case "read":
    case "read_file":
    case "cat":
      return {
        title: "Read",
        description: filePath,
        displayVariant: "read-file",
        targetPath: filePath,
      };

    case "grep":
    case "search":
    case "rg": {
      const pattern = extractString(input, "pattern");
      return {
        title: "Search",
        description: pattern,
        displayVariant: "grep",
      };
    }

    case "glob":
    case "find":
    case "ls": {
      const pattern = extractString(input, "pattern");
      return {
        title: "Find",
        description: pattern,
        displayVariant: "glob",
      };
    }

    case "web_search": {
      const query = extractString(input, "query") || extractString(input, "url");
      return {
        title: "Web search",
        description: query ? truncateCommand(query) : undefined,
        displayVariant: "web-search",
      };
    }

    case "task":
    case "agent":
    case "spawn": {
      const desc =
        extractString(input, "description") ??
        extractString(input, "prompt");
      return {
        title: "Task",
        description: desc ? truncateCommand(desc) : undefined,
      };
    }

    case "todo":
    case "todo_write":
    case "todowrite":
      return { title: "Plan" };

    default: {
      const toolName = bareToolName(part.tool);
      const step = appStep(toolName) ?? { title: unknownTitle(toolName) };
      const subject = ["pattern", "query", "url", "title"].map((key) => extractString(input, key)).find(Boolean);
      return {
        ...step,
        description: command ?? filePath ?? (subject && truncateCommand(subject)),
        ...(toolName.toLowerCase() !== step.title.toLowerCase() && { toolName }),
      };
    }
  }
}

function truncateCommand(cmd: string): string {
  const first = cmd.split("\n")[0];
  return first.length > 60 ? first.slice(0, 57) + "..." : first;
}

/** Extract error text from a tool part, if any. */
export function getToolErrorText(
  part: ToolPart,
  fallback?: string,
): string | undefined {
  if (part.state.status !== "error") return undefined;
  return part.state.error || fallback;
}
