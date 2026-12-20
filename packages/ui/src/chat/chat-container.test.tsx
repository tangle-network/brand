import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ToolPart } from "../types/parts";
import { ChatContainer } from "./chat-container";

const messages = [{ id: "press", role: "assistant" as const }];
const action = { id: "read", label: "Read shift log" };
const actions = { type: "actions", actions: [action] };

function tool(status: ToolPart["state"]["status"], output: unknown): ToolPart {
  return { type: "tool", id: "log", tool: "render_ui", state: { status, output } };
}

describe.each(["runs", "timeline"] as const)("generated artifacts in %s", (presentation) => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows a valid snapshot before completion and returns the saved action to the host", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    const onOpenUIAction = vi.fn();
    const props = { messages, presentation, onOpenUIAction, isStreaming: true };
    const { rerender } = render(<ChatContainer {...props} partMap={{
      press: [tool("running", { type: "actions" })],
    }} />);
    expect(screen.queryByRole("button", { name: action.label })).toBeNull();

    rerender(<ChatContainer {...props} partMap={{
      press: [tool("running", { openui: JSON.stringify(actions) })],
    }} />);
    const button = screen.getByRole("button", { name: action.label });
    button.focus();

    rerender(<ChatContainer {...props} partMap={{
      press: [tool("completed", { schema: { ui: [actions] } })],
    }} />);
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(onOpenUIAction).toHaveBeenCalledExactlyOnceWith(action);

    rerender(<ChatContainer {...props} enableOpenUI={false} partMap={{
      press: [tool("completed", actions)],
    }} />);
    expect(screen.queryByRole("button", { name: action.label })).toBeNull();
  });
});

it("keeps artifact answers connected inside a run that also used a file tool", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  try {
    const onAction = vi.fn();
    const read: ToolPart = { type: "tool", id: "read-file", tool: "read",
      state: { status: "completed", input: { filePath: "shift.md" }, output: "Press 04" } };
    const partMap = { press: [read, tool("running", { schema: actions })] };
    const { rerender } = render(<ChatContainer messages={messages} partMap={partMap} onOpenUIAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: action.label }));
    expect(onAction).toHaveBeenCalledExactlyOnceWith(action);
    rerender(<ChatContainer messages={messages} partMap={partMap} enableOpenUI={false} />);
    expect(screen.queryByRole("button", { name: action.label })).toBeNull();
    expect(screen.getByRole("button", { name: /shift.md/ })).toBeVisible();
  } finally {
    vi.unstubAllGlobals();
  }
});
