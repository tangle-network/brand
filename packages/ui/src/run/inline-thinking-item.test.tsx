import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatContainer } from "../chat/chat-container";
import { useSdkSession } from "../hooks/use-sdk-session";
import { spriteFor } from "../primitives/sprite";
import type { ReasoningPart } from "../types/parts";
import { InlineThinkingItem } from "./inline-thinking-item";

const TEXT = "**Ensuring workspace configuration** I need to be cautious because the saved file is not verifiable.";

function part(active: boolean): ReasoningPart {
  return { type: "reasoning", text: TEXT, time: active ? { start: Date.now() } : { start: 0, end: 4_000 } };
}

describe("InlineThinkingItem", () => {
  it("previews the reasoning as plain text, never raw markdown marks", () => {
    const { container } = render(<InlineThinkingItem part={part(false)} />);
    expect(container.textContent).toContain("Ensuring workspace configuration I need to be cautious");
    expect(container.textContent).not.toContain("**");
  });

  it("carries a mark that no kind of file uses", () => {
    const { container } = render(<InlineThinkingItem part={part(false)} />);
    const mark = container.querySelector<HTMLElement>("[data-work-sprite]")!.dataset.workSprite;
    const files = ["plot.webp", "report.md", "ledger.csv", "main.ts", "voice.wav", "movie.mp4", "scan.pdf", "run.log", "blob"];
    expect(files.map(filename => spriteFor({ filename }))).not.toContain(mark);
  });

  it("opens while the model thinks, by default", () => {
    render(<InlineThinkingItem part={part(true)} />);
    expect(screen.getByRole("button", { expanded: true })).toBeInTheDocument();
  });

  it("stays closed while the model thinks when the product keeps deliberation out of view", () => {
    render(<InlineThinkingItem part={part(true)} openWhileActive={false} />);
    expect(screen.getByRole("button", { expanded: false })).toBeInTheDocument();
    expect(screen.getByText("Thinking…")).toBeInTheDocument();
  });
});

it("paints a message, tool output and two independent thoughts through 60 frames", () => {
  vi.useFakeTimers();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  let session: ReturnType<typeof useSdkSession>;
  function Transcript() {
    session = useSdkSession();
    return <ChatContainer {...session} presentation="timeline" />;
  }
  const view = render(<Transcript />);
  try {
    act(() => { session.beginAssistantMessage({ id: "night" }); });
    let text = "";
    for (let frame = 0; frame < 60; frame++) {
      const piece = String.fromCharCode(97 + frame % 26);
      text += piece;
      act(() => {
        for (const id of ["first", "second", "reply", "output"]) {
          const part = id === "reply" ? { type: "text", id }
            : id === "output" ? { type: "tool", id, tool: "lookup", status: "running" }
            : { type: "reasoning", id, time: { start: 1 } };
          session.applySdkEvent({ type: "message.part.updated", data: { part, delta: id === "second" ? piece.toUpperCase() : piece } });
        }
        vi.advanceTimersByTime(16);
      });
      const thoughts = Array.from(view.container.querySelectorAll(".tangle-thinking-row .tangle-prose"));
      expect(thoughts.map(node => node.textContent)).toEqual([text, text.toUpperCase()]);
      expect(view.container.querySelector('[data-timeline-step="prose"] p')?.textContent).toBe(text);
      expect(view.container.querySelector("pre code")?.textContent).toBe(text);
    }
    const rows = view.container.querySelectorAll(".tangle-thinking-row button");
    fireEvent.click(rows[0]!);
    expect(rows[0]).toHaveAttribute("aria-expanded", "false");
    expect(rows[1]).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(rows[1]!);
    fireEvent.click(rows[0]!);
    expect(rows[0]).toHaveAttribute("aria-expanded", "true");
    expect(rows[1]).toHaveAttribute("aria-expanded", "false");
  } finally {
    view.unmount();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it("keeps successive anonymous thoughts and drains the last frame before completion", () => {
  vi.useFakeTimers();
  const view = renderHook(() => useSdkSession());
  try {
    act(() => {
      const session = view.result.current;
      session.beginAssistantMessage({ id: "roster" });
      for (const [start, text] of [[0, "Read the roster."], [20, "Check the handoff."]] as const) {
        session.applySdkEvent({ type: "message.part.updated", data: {
          part: { type: "reasoning", text, time: { start, end: start + 10 } },
        } });
      }
      session.completeAssistantMessage({ finalText: "The handoff is at six." });
    });
    expect(view.result.current.partMap.roster.map(part => "text" in part && part.text)).toEqual([
      "Read the roster.", "Check the handoff.", "The handoff is at six.",
    ]);
    act(() => {
      const session = view.result.current;
      session.beginAssistantMessage({ id: "later" });
      session.applySdkEvent({ type: "message.part.updated", data: { part: { type: "text" }, delta: "late" } });
      session.replaceHistory([]);
      vi.advanceTimersByTime(32);
    });
    expect(view.result.current.partMap).toEqual({});
  } finally {
    view.unmount();
    vi.useRealTimers();
  }
});
