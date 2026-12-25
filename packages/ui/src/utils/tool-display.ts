import type { ToolPart } from "../types/parts";
import type { ToolDisplayMetadata } from "../types/tool-display";
import type { ToolCategory } from "../types/run";

// ---------------------------------------------------------------------------
// Tool name normalisation
// ---------------------------------------------------------------------------

const TOOL_NAME_PREFIX = "tool:";

function normalizeToolName(tool: string | undefined): string {
  const n = tool?.toLowerCase() ?? "";
  return n.startsWith(TOOL_NAME_PREFIX) ? n.slice(TOOL_NAME_PREFIX.length) : n;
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
    extractString(input, "file")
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
    case "sed":
      return "edit";
    case "glob":
    case "find":
    case "ls":
      return "search";
    case "web_search":
    case "web_fetch":
    case "fetch":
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

    case "web_search":
    case "web_fetch":
    case "fetch": {
      const query =
        extractString(input, "query") ?? extractString(input, "url");
      return {
        title: name === "web_search" ? "Web search" : "Fetch",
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

    default:
      return {
        title: part.tool || "Tool",
        description:
          command ??
          filePath ??
          extractString(input, "pattern") ??
          extractString(input, "query"),
      };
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
