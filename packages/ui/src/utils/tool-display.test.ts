import { describe, expect, it } from "vitest";
import type { ToolPart } from "../types/parts";
import { getToolDisplayMetadata } from "./tool-display";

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
    ["web_fetch", { url: "https://vitest.dev" }, "Fetch", "https://vitest.dev"],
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

  const asked = { questions: [{ question: "May I delete the old exports?", options: [{ label: "Yes" }] }] };
  it.each([
    ["tangle-interaction-b3c84849d863_ask_user", asked, "Asked", "May I delete the old exports?"],
    ["mcp__tangle-interaction-b3c84849d863__ask_user", asked, "Asked", "May I delete the old exports?"],
    ["AskUserQuestion", asked, "Asked", "May I delete the old exports?"],
    ["ask_user", { question: "Which branch?" }, "Asked", "Which branch?"],
    ["tangle-interaction-b3c84849d863_request_plan", { plan: "1. Read" }, "Proposed a plan", undefined],
  ])("says that %s reached the person, not the tool's name", (tool, input, title, description) => {
    expect(getToolDisplayMetadata(part(tool, input))).toEqual({ title, description });
  });

  it("names unknown tools by their tool name", () => {
    const meta = getToolDisplayMetadata(part("custom_probe", { pattern: "p" }));
    expect(meta.title).toBe("custom_probe");
    expect(meta.description).toBe("p");
  });
});
