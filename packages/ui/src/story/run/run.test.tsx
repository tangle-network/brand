import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AgentRunCard } from "./agent-run-card";
import { RunOutcomes } from "./run-outcomes";
import { RunTimeline } from "./run-timeline";
import { followRun, runAt, type AgentRun } from "./types";

const agent = (id: string) => ({ id, name: id, logo: `/${id}.svg` });
const run = (id: string, startMs: number, endMs?: number, extra: Partial<AgentRun> = {}): AgentRun =>
  ({ id, agent: agent(id), sandboxId: `sandbox-${id}`, startMs, endMs, ...extra });

describe("runAt", () => {
  it("works out status, time and checks from the shared clock", () => {
    const r = run("a", 1_000, 11_000, { outcome: "passed", checks: { total: 41, done: 2, steps: [{ atMs: 9_000, done: 41 }] } });
    expect(runAt(r, 500)).toEqual({ status: "starting", elapsedMs: 0, progress: { total: 41, done: 2 } });
    expect(runAt(r, 5_000)).toEqual({ status: "working", elapsedMs: 4_000, progress: { total: 41, done: 2 } });
    expect(runAt(r, 9_500).progress).toEqual({ total: 41, done: 41 });
    expect(runAt(r, 20_000)).toMatchObject({ status: "passed", elapsedMs: 10_000 });
  });
  it("lets a live status win", () => {
    expect(runAt(run("a", 0, undefined, { status: "stalled" }), 5_000).status).toBe("stalled");
  });
});

describe("followRun", () => {
  const runs = [run("short", 0, 10_000), run("mid", 0, 30_000), run("long", 0, 80_000)];
  it("stays on the current run while it works", () => expect(followRun(runs, 5_000, "short")).toBe("short"));
  it("cuts to the run that finishes next with time left to watch", () => {
    expect(followRun(runs, 12_000, "short")).toBe("mid");
    expect(followRun(runs, 27_000, "mid")).toBe("mid");
    expect(followRun(runs, 31_000, "mid")).toBe("long");
  });
  it("follows the run that printed last when live data says so", () => {
    const live = [run("a", 0, undefined, { lastOutputAtMs: 100 }), run("b", 0, undefined, { lastOutputAtMs: 8_800 })];
    expect(followRun(live, 9_000, "a")).toBe("b");
  });
  it("holds a live run on screen while three agents take turns printing every 200 ms", () => {
    let current: string | undefined = "a", since = 0, switches = 0;
    for (let t = 0; t <= 6_000; t += 50) {
      const turn = Math.floor(t / 200) % 3;
      const live = ["a", "b", "c"].map((id, index) => run(id, 0, undefined, { lastOutputAtMs: Math.floor((t - ((turn - index + 3) % 3) * 200) / 200) * 200 }));
      const next = followRun(live, t, current, since);
      if (next !== current) { switches++; current = next; since = t; }
    }
    expect(switches).toBeLessThanOrEqual(1);
  });
  it("moves a live stage to the agent that printed last once the current one is quiet for 8 s", () => {
    const live = [run("a", 0, undefined, { lastOutputAtMs: 1_000 }), run("b", 0, undefined, { lastOutputAtMs: 9_500 })];
    expect(followRun(live, 8_500, "a", 0)).toBe("a");
    expect(followRun(live, 9_600, "a", 0)).toBe("b");
  });
  it("keeps the last run on stage once every run is done", () => expect(followRun(runs, 90_000, "long")).toBe("long"));
});

describe("AgentRunCard", () => {
  it("is a button that reports the pin and says what the bar shows", () => {
    const onSelect = vi.fn();
    render(<AgentRunCard agent={agent("codex")} sandboxId="sandbox-1" status="working" elapsedMs={31_000} progress={{ done: 29, total: 41 }} pinned onSelect={onSelect} />);
    const button = screen.getByRole("button", { name: /codex, running, 0:31, 29 of 41 checks pass/ });
    expect(button).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledOnce();
  });
  it("is a link when given an address", () => {
    render(<AgentRunCard agent={agent("pi")} sandboxId="sandbox-2" status="passed" elapsedMs={5_100} href="/dashboard/sandbox/sandbox-2" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/dashboard/sandbox/sandbox-2");
  });
});

describe("RunTimeline", () => {
  it("draws one bar per run and picks a run on click", () => {
    const onSelect = vi.fn();
    render(<RunTimeline runs={[run("a", 0, 20_000, { outcome: "passed", costUsd: 0.0022 }), run("b", 0, 40_000, { outcome: "failed" })]} clockMs={50_000} activeId="a" onSelect={onSelect} />);
    const bars = screen.getAllByRole("button");
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute("aria-pressed", "true");
    expect(bars[1]).toHaveAccessibleName(/b: failed/);
    fireEvent.click(bars[1]);
    expect(onSelect).toHaveBeenCalledWith("b");
    expect(screen.getByText("$0.0022")).toBeInTheDocument();
  });
});

describe("RunTimeline scores", () => {
  it("shows each run's own check count, not a fixed one", () => {
    const checks = (done: number) => ({ total: 41, done: 2, steps: [{ atMs: 10_000, done }] });
    render(<RunTimeline runs={[run("a", 0, 20_000, { outcome: "passed", checks: checks(41), score: 1 }), run("b", 0, 30_000, { outcome: "failed", checks: checks(37) })]}
      clockMs={40_000} scoreLabel="Tests" formatScore={() => "41/41"} />);
    expect(screen.getByText("41/41")).toBeInTheDocument();
    expect(screen.getByText("37/41")).toBeInTheDocument();
  });
});

describe("RunOutcomes", () => {
  it("puts tests and writes before reading files", () => {
    render(<RunOutcomes rows={[{ agent: agent("claude"), sandboxId: "sandbox-4", durationMs: 27_900, outcome: "passed", summary: "Done.",
      commands: ["cat PROMPT.md PROGRESS.md | head -40", "ls . src", "cat > src/cron.js <<'EOF'", "npm test 2>&1 | tail -5"] }]} />);
    fireEvent.click(screen.getByRole("link", { name: /View run record/ }));
    const shown = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(shown).toContain("npm test 2>&1 | tail -5");
    expect(shown).toContain("wrote src/cron.js");
    expect(shown).toContain("and 2 more");
    expect(shown.join(" ")).not.toContain("PROMPT.md");
  });

  it("leads with a measured result and retains the stopped verdict", () => {
    render(<RunOutcomes rows={[{ agent: agent("claude"), sandboxId: "sandbox-5", durationMs: 248_200, outcome: "stopped", summary: "",
      measure: { label: "bench/parse.js", before: "1,330 ms", after: "224 ms", result: "5.9× faster" } }]} />);
    expect(screen.getByRole("heading", { name: "5.9× faster" })).toBeInTheDocument();
    expect(screen.getByText("Stopped")).toBeInTheDocument();
    expect(screen.getByText("224 ms")).toBeInTheDocument();
  });

  it("starts a card's headline with a capital", () => {
    render(<RunOutcomes rows={[{ agent: agent("opencode"), sandboxId: "sandbox-6", durationMs: 334_000, outcome: "stopped", summary: "",
      measure: { label: "Benchmark", before: "1,282 ms", after: "unchanged", result: "no change" } }]} />);
    expect(screen.getByRole("heading", { name: "No change" })).toBeInTheDocument();
  });

  it("shows what the agent did, not only that it ran", () => {
    render(<RunOutcomes rows={[{ agent: agent("kimi"), sandboxId: "sandbox-3", durationMs: 77_500, costUsd: 0.009809, outcome: "passed",
      tests: { before: 2, after: 41, total: 41 }, files: [{ path: "src/cron.js" }, { path: "PROGRESS.md" }], diff: { added: 139, removed: 3 },
      commands: ["npm test"], summary: "src/cron.js is implemented and all 41 tests pass." }]} />);
    expect(screen.getByText("src/cron.js is implemented and all 41 tests pass.")).toBeInTheDocument();
    expect(screen.getByText("PROGRESS.md")).toBeInTheDocument();
    expect(screen.getByText("+139")).toBeInTheDocument();
    expect(screen.getByText("npm test")).toBeInTheDocument();
    expect(screen.getByText("1:17 · $0.0098")).toBeInTheDocument();
  });
});
