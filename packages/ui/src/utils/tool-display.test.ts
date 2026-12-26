import { describe, expect, it } from "vitest";
import type { ToolPart } from "../types/parts";
import { getToolCategory, getToolDisplayMetadata } from "./tool-display";

function part(tool: string, input: unknown): ToolPart {
  return {
    type: "tool",
    id: `id-${tool}`,
    tool,
    state: { status: "completed", input },
  };
}

describe("getToolDisplayMetadata", () => {
  it.each([
    ["read", { file_path: "/home/u/project/src/app.ts" }, "Read", "/home/u/project/src/app.ts"],
    ["edit", { path: "src/app.ts" }, "Edit", "src/app.ts"],
    ["write", { file: "src/new.ts" }, "Write", "src/new.ts"],
    ["bash", { command: "pnpm test --run" }, "Shell", "pnpm test --run"],
    ["grep", { pattern: "useCallback" }, "Search", "useCallback"],
    ["glob", { pattern: "src/**/*.ts" }, "Find", "src/**/*.ts"],
    ["web_search", { query: "vitest mocking" }, "Web search", "vitest mocking"],
    ["web_fetch", { url: "https://vitest.dev" }, "Read a web page", "https://vitest.dev"],
    ["task", { description: "audit routes" }, "Task", "audit routes"],
  ])("%s → bare verb title, subject in the description only", (tool, input, title, description) => {
    const meta = getToolDisplayMetadata(part(tool, input));
    expect(meta.title).toBe(title);
    expect(meta.description).toBe(description);
    expect(meta.title).not.toContain(description);
  });

  it.each([
    ["/bin/bash -lc 'pnpm test --run'", "pnpm test --run"],
    ['/usr/bin/zsh -c "rg \'alpha beta\' lib"', "rg 'alpha beta' lib"],
    ["sh -c 'rg '\"'\"'title'\"'\"' src'", "rg 'title' src"],
    ['bash -lc "printf \\"ok\\""', 'printf "ok"'],
    ["bash -lc 'pnpm test\npnpm build'", "pnpm test…"],
    ["bash -lc 'pnpm test' && pwd", "bash -lc 'pnpm test' && pwd"],
    ["bash -lc 'echo $1' shell task", "bash -lc 'echo $1' shell task"],
  ])("summarises %s without changing the recorded command", (command, subject) => {
    const shell = getToolDisplayMetadata(part("shell", { commandLine: command }));
    expect(shell.description).toBe(subject);
    expect(shell.commandSnippet).toBe(command);
  });

  it("keeps the untruncated path and command for consumers that need them", () => {
    const edit = getToolDisplayMetadata(part("edit", { file_path: "/a/b/c/d/e.ts" }));
    expect(edit.targetPath).toBe("/a/b/c/d/e.ts");
    expect(edit.diffFilePath).toBe("/a/b/c/d/e.ts");

    const long = "x".repeat(80);
    const shell = getToolDisplayMetadata(part("bash", { command: long }));
    expect(shell.commandSnippet).toBe(long);
    expect(shell.description).toHaveLength(60);
  });

  it("falls back to the verb alone when the input carries no subject", () => {
    expect(getToolDisplayMetadata(part("read", {})).title).toBe("Read");
    expect(getToolDisplayMetadata(part("read", {})).description).toBeUndefined();
    expect(getToolDisplayMetadata(part("todowrite", { todos: [] }))).toEqual({ title: "Plan" });
  });

  // Calls as an agent on a sandbox's desktop recorded them.
  it.each([
    ["tangle-sandbox_open_url", { url: "https://sandbox.tangle.tools/pricing" }, "opened https://sandbox.tangle.tools/pricing", "Opened", "https://sandbox.tangle.tools/pricing"],
    ["tangle-sandbox_click_element", { ref: "le2a" }, 'clicked le2a (link "Snapshots and forks") via cdp', "Clicked Snapshots and forks", undefined],
    ["tangle-sandbox_click_element", { ref: "b9" }, "clicked b9", "Clicked", undefined],
    ["mcp__tangle-sandbox__click_element", { ref: "b2" }, [{ type: "text", text: 'clicked b2 (button "Say "yes"")\n\nnew: dialog "Done"' }], 'Clicked Say "yes"', undefined],
    ["tangle-sandbox_type_into_element", { ref: "t4", text: "hunter2" }, 'typed into t4 (textbox "Password")', "Typed into Password", undefined],
    ["tangle-sandbox_computer_use", { action: "scroll", scroll_direction: "down", scroll_amount: 5 }, "scroll ok", "Scrolled down", undefined],
    ["tangle-sandbox_computer_use", { action: "type", text: "hunter2" }, "type ok", "Typed", undefined],
    ["tangle-sandbox_computer_use", { action: "key", text: "Return" }, "keypress ok", "Pressed Return", undefined],
    ["tangle-sandbox_computer_use", { action: "screenshot" }, "screenshot captured", "Looked at the screen", undefined],
    ["tangle-sandbox_read_screen", {}, "# Browser (cdp)", "Read the screen", undefined],
    ["tangle-sandbox_do_steps", { steps: [{ ref: "t1", text: "64.15" }, { ref: "t2", text: "hunter2" }] }, "did all 2 steps", "Filled in 2 fields", undefined],
    ["tangle-sandbox_do_steps", { steps: [{ ref: "t1", text: "64.15" }, { ref: "b2" }, { ref: "b3" }] }, "did 1 of 3 steps. Step 2: b2 is gone", "Did 1 of 3 steps", undefined],
  ])("says what %s did on the desktop, and never what it typed", (tool, input, output, title, description) => {
    const { state, ...rest } = part(tool, input);
    const done = getToolDisplayMetadata({ ...rest, state: { ...state, output } });
    expect(done).toEqual({ title, ...(description && { description }) });
  });

  it("says a desktop call is still under way", () => {
    const { state, ...rest } = part("tangle-sandbox_click_element", { ref: "le2a" });
    expect(getToolDisplayMetadata({ ...rest, state: { ...state, status: "running" } }).title).toBe("Clicking");
  });

  const question = "May I delete the old exports to make room for tonight's, or should I stop the job?";
  const asked = { questions: [{ question, options: [{ label: "Yes" }] }] };
  it.each([
    ["tangle-interaction-b3c84849d863_ask_user", asked, "Asked", question],
    ["mcp__tangle-interaction-b3c84849d863__ask_user", asked, "Asked", question],
    ["AskUserQuestion", asked, "Asked", question],
    ["ask_user", { question: "Which branch?" }, "Asked", "Which branch?"],
    ["tangle-interaction-b3c84849d863_request_plan", { plan: "1. Read" }, "Proposed a plan", undefined],
  ])("says that %s reached the person, not the tool's name", (tool, input, title, description) => {
    expect(getToolDisplayMetadata(part(tool, input))).toEqual({ title, description, prose: description && true });
  });

  // Names the agents we run give their own tools.
  it.each([
    ["webfetch", { url: "https://vitest.dev/guide" }, "Read a web page", "https://vitest.dev/guide", "web"],
    ["WebFetch", { url: "https://vitest.dev/guide", prompt: "Summarise" }, "Read a web page", "https://vitest.dev/guide", "web"],
    ["websearch", { query: "vitest mocking" }, "Web search", "vitest mocking", "web"],
    ["exec_command", { cmd: "pnpm test" }, "Shell", "pnpm test", "command"],
    ["run_shell_command", { command: "pnpm test" }, "Shell", "pnpm test", "command"],
    ["apply_patch", { changes: [{ path: "src/a.ts" }, { path: "src/b.ts" }] }, "Edit", "src/a.ts and 1 more", "edit"],
    ["apply_patch", { patchText: "*** Begin Patch\n*** Update File: src/a.ts\n@@" }, "Edit", "src/a.ts", "edit"],
    ["NotebookEdit", { notebook_path: "study.ipynb" }, "Edit", "study.ipynb", "edit"],
    ["skill", { name: "pdf" }, "Used a skill", "pdf", "other"],
    ["spawn_agent", { prompt: "Audit the routes" }, "Task", "Audit the routes", "task"],
    ["update_plan", { plan: [] }, "Plan", undefined, "todo"],
    ["question", { questions: [{ question: "Which branch?" }] }, "Asked", "Which branch?", "other"],
    ["ExitPlanMode", { plan: "1. Read" }, "Proposed a plan", undefined, "other"],
  ])("puts an agent's own %s in plain words", (tool, input, title, description, category) => {
    const meta = getToolDisplayMetadata(part(tool, input));
    expect([meta.title, meta.description, meta.toolName]).toEqual([title, description, undefined]);
    expect(getToolCategory(tool)).toBe(category);
  });

  it("says a page is still being read", () => {
    const { state, ...rest } = part("webfetch", { url: "https://vitest.dev" });
    expect(getToolDisplayMetadata({ ...rest, state: { ...state, status: "running" } }).title).toBe("Reading a web page");
  });

  it.each([
    ["github_create_issue", "GitHub: create issue", "github"],
    ["mcp__github__create_issue", "GitHub: create issue", "github"],
    ["mcp__claude_ai_Gmail__search_threads", "Gmail: search threads", "gmail"],
    ["slack_slack_post_message", "Slack: post message", "slack"],
    ["googlesheets_append_row", "Google Sheets: append row", "google-sheets"],
    // The names the hub serves its connections under, as Claude Code and OpenCode spell them.
    ["mcp__github-1a2b3c4d-tools__github_issues_create", "GitHub: create issues", "github"],
    ["gmail-1a2b3c4d-send_gmail_messages_send", "Gmail: send messages", "gmail"],
    ["google-ads-1a2b3c4d-tools_google-ads_customers_listAccessible", "Google Ads: customers list accessible", "google-ads"],
  ])("gives %s its app and the action in words", (tool, title, app) => {
    expect(getToolDisplayMetadata(part(tool, { title: "Broken link" }))).toEqual({ title, app, description: "Broken link", toolName: tool });
  });

  it.each([
    ["custom_probe", "Custom probe"],
    ["getHTTPStatus", "Get HTTP status"],
    ["mcp__agent-runtime-coordination__submit_result", "Submit result"],
    // Words that are also an app's name do not make it that app's tool.
    ["linear_regression", "Linear regression"],
    ["messages_send", "Messages send"],
  ])("splits %s into its words and claims nothing more", (tool, title) => {
    expect(getToolDisplayMetadata(part(tool, { pattern: "p" }))).toEqual({ title, description: "p", toolName: tool });
  });
});
