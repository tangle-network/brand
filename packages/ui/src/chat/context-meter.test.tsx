import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ContextMeter, contextSummary, formatTokens } from "./context-meter";

const open = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("ContextMeter", () => {
  it("names its reading and opens the parts, the cache and the estimate note", () => {
    render(<ContextMeter reading={{
      runner: "OpenCode", model: "GLM 5.3", window: 200_000, used: 38_214, usedExact: true, estimate: "about 4 characters a token",
      parts: [{ kind: "instructions", tokens: 3_120 }, { kind: "answer", tokens: 1_164, exact: true }],
      cache: { read: 29_900, write: 2_140, fresh: 5_010, costUsd: 0.0182 },
    }} />);
    const trigger = screen.getByRole("button", { name: /Context window: 38.2k of 200k tokens, 19%/ });
    expect(trigger).toHaveTextContent("38.2k of 200k");
    fireEvent.click(trigger);
    const parts = screen.getByRole("list", { name: "Parts of the context window" });
    expect(within(parts).getByText("Instructions").closest("li")).toHaveTextContent("≈3.1k");
    expect(within(parts).getByText("This answer").closest("li")).toHaveTextContent(/^This answer1.2k$/);
    expect(screen.getByRole("progressbar", { name: "What the context window held" })).toHaveAttribute("aria-valuemax", "200000");
    expect(screen.getByText("From cache").nextSibling).toHaveTextContent("29.9k");
    expect(screen.getByText("This answer cost $0.02.")).toBeInTheDocument();
    expect(screen.getByText(/estimated at about 4 characters a token/)).toBeInTheDocument();
  });

  it("says a new runner's cache started cold and what was carried over", () => {
    render(<ContextMeter reading={{
      runner: "Codex", window: 272_000, used: 21_700, usedExact: true,
      handoff: { from: "OpenCode", carriedTurns: 3, carriedTokens: 8_960 },
      cache: { read: 0, fresh: 19_980 },
    }} />);
    open(/Context window/);
    expect(screen.getByText(/Moved from OpenCode\. 3 earlier turns were carried over as text \(≈9k tokens\)\. The cache started cold: OpenCode's provider keeps its own cache\./)).toBeInTheDocument();
    expect(screen.getByText("Into cache").nextSibling).toHaveTextContent("Not reported");
  });

  it("on a return, says the runner's own session held the earlier turns and what its cache read", () => {
    render(<ContextMeter reading={{
      runner: "OpenCode", window: 200_000, used: 44_900, usedExact: true,
      handoff: { from: "Codex", carriedTurns: 1, returning: true },
      cache: { read: 37_200 },
    }} />);
    open(/Context window/);
    expect(screen.getByText(/Back in OpenCode after Codex\. Its own session still held the earlier turns, and 1 turn from Codex was carried over\. 37\.2k tokens were read from this provider's cache\./)).toBeInTheDocument();
    expect(screen.queryByText(/started cold/)).toBeNull();
  });

  it("never claims a cold or warm cache the runner did not report", () => {
    render(<ContextMeter reading={{ runner: "Hermes", handoff: { from: "Codex", carriedTurns: 2 } }} />);
    open(/Context window/);
    expect(screen.getByText(/Moved from Codex\. 2 earlier turns were carried over as text\. Codex's provider cache does not move with the chat\./)).toBeInTheDocument();
  });

  it("warns near a full window and marks the trigger", () => {
    render(<ContextMeter reading={{ window: 100_000, used: 90_000, usedExact: true }} />);
    const trigger = screen.getByRole("button", { name: /90k of 100k tokens, 90%/ });
    expect(trigger).toHaveAttribute("data-near-full");
    fireEvent.click(trigger);
    expect(screen.getByText(/Nearly full/)).toBeInTheDocument();
  });

  it("reads plainly when the runner reported nothing", () => {
    render(<ContextMeter reading={{ runner: "Hermes", parts: [{ kind: "conversation", tokens: 7_400 }] }} />);
    const trigger = screen.getByRole("button", { name: "Context window: Context not reported. Show what it held." });
    expect(trigger).toHaveTextContent("Context");
    fireEvent.click(trigger);
    expect(screen.getByText(/Hermes did not report what its context held for this answer\./)).toBeInTheDocument();
    expect(screen.getByText(/estimated\. Other counts are the runner's own\./)).toBeInTheDocument();
  });

  it("states a summary's before and after", () => {
    render(<ContextMeter reading={{ window: 200_000, used: 31_400, usedExact: true, compaction: { before: 188_000, after: 27_800 } }} />);
    open(/Context window/);
    expect(screen.getByText("The runner summarized earlier turns to make room: 188k became 27.8k.")).toBeInTheDocument();
  });
});

describe("formatTokens and contextSummary", () => {
  it("rounds to a short count", () => {
    expect([950, 3_412, 38_214, 200_000, 1_048_576].map(formatTokens)).toEqual(["950", "3.4k", "38.2k", "200k", "1.05M"]);
  });

  it("marks an estimated total", () => {
    expect(contextSummary({ used: 12_000 })).toBe("about 12k tokens in context");
    expect(contextSummary({ used: 12_000, usedExact: true, window: 128_000 })).toBe("12k of 128k tokens, 9%");
  });
});
