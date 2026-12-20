import { useMemo, useState } from "react"
import checksArt from "./checks.webp"
import type { Meta, StoryObj } from "@storybook/react"
import "./run.css"
import { AgentRunCard, RunBoard, RunFanout, RunOutcomes, RunTimeline, TerminalStage, Wire, useRunClock, runAt, type AgentRun, type RunOutcome, type RunTask } from "./index"
import type { AgentRef } from "../agent"
// Real recordings. The evolve run: live Claude Code and OpenCode terminals attached from the TypeScript SDK at 80 columns,
// each in its own sandbox on tangle-network/sandbox-demo with the evolve skill on its profile (18 Dec 2026); the tests,
// the benchmark and the patch were read in each sandbox before it was deleted. The cron run: tangle-website public/recordings/agent-grid/ (16 Dec 2026, production sandboxes, deleted
// after the run; numbers from src/data/recordings/agent-grid.json). The Collatz runs: live Claude Code and OpenCode terminals
// attached from the TypeScript SDK with the be-ambitious skill on the profile (18 Dec 2026). The rest: Sandbox's harness
// catalog captures (18 Nov 2026), as pinned in tangle-website public/recordings/harnesses/.
import claudeCron from "../../../fixtures/story-run/claude-code-2.cast?url"
import codexCron from "../../../fixtures/story-run/codex-1.cast?url"
import kimiCron from "../../../fixtures/story-run/kimi-code.cast?url"
import claudeEvolve from "../../../fixtures/story-run/claude-code-evolve.cast?url"
import opencodeEvolve from "../../../fixtures/story-run/opencode-evolve.cast?url"
import claudeEvolvePatch from "../../../fixtures/story-run/claude-code-evolve.patch?raw"
import claudeCollatz from "../../../fixtures/story-run/claude-code-collatz.cast?url"
import piCast from "../../../fixtures/story-run/pi.cast?url"
import hermesCast from "../../../fixtures/story-run/hermes.cast?url"
import openclawCast from "../../../fixtures/story-run/openclaw-headless.cast?url"
import primeCast from "../../../fixtures/story-run/prime-headless.cast?url"
import droidsCast from "../../../fixtures/story-run/factory-droids-headless.cast?url"
import exoCast from "../../../fixtures/story-run/exo-headless.cast?url"
import nanocodeCast from "../../../fixtures/story-run/nanocode-headless.cast?url"
import acpCast from "../../../fixtures/story-run/acp-headless.cast?url"
import claudeLogo from "../../product-marks/claude-code.svg?url"
import codexLogo from "../../product-marks/codex.png?url"
import kimiLogo from "../../product-marks/kimi-code.png?url"
import opencodeLogo from "../../product-marks/opencode.svg?url"
import piLogo from "../../product-marks/pi.svg?url"
import hermesLogo from "../../product-marks/hermes.png?url"
import openclawLogo from "../../product-marks/openclaw.png?url"
import primeLogo from "../../product-marks/prime-agent.png?url"
import droidsLogo from "../../product-marks/factory-droids.svg?url"
import exoLogo from "../../product-marks/exo.svg?url"
import nanocodeLogo from "../../product-marks/nanocode.svg?url"
import acpLogo from "../../product-marks/acp.png?url"

const meta: Meta = { title: "Story/Run", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

const page = (children: React.ReactNode) => <main style={{ padding: "40px 16px 64px", maxWidth: 1240, margin: "0 auto" }}>{children}</main>

// ---------- The cron run, 16 Dec 2026: three different agents, one task ----------
const claude: AgentRef = { id: "claude-code", name: "Claude Code", logo: claudeLogo, version: "2.1.332", model: { name: "Sonnet 5.5" } }
const codex: AgentRef = { id: "codex", name: "Codex", logo: codexLogo, version: "codex-cli 0.169.0", model: { name: "GPT-6.3-Astra" } }
const kimi: AgentRef = { id: "kimi-code", name: "Kimi Code", logo: kimiLogo, version: "2.6.3", model: { name: "kimi-for-coding" } }

const cronTask: RunTask = {
  text: "Implement src/cron.js to the spec in SPEC.md. Run npm test as you go and stop when all tests pass.",
  repo: { url: "https://github.com/tangle-network/sandbox-demo", ref: "ralph-cron" },
  checks: { done: 2, total: 41 },
}
// startMs is each sandbox's start on the run's clock (castStartOffsetMs); the 41 comes where the agent's own output first says so.
const cron = (id: string, agent: AgentRef, sandboxId: string, startMs: number, durationMs: number, passAtMs: number, costUsd: number, src: string): AgentRun => ({
  id, agent, sandboxId, startMs, endMs: startMs + durationMs, outcome: "passed", costUsd, score: 1,
  checks: { total: 41, done: 2, steps: [{ atMs: startMs + passAtMs, done: 41 }] }, terminal: { kind: "cast", src },
})
const cronRuns: AgentRun[] = [
  cron("claude-code-2", claude, "sandbox-us1-241d99da21d6", 295, 27_900, 24_040, 0.002236, claudeCron),
  cron("codex-1", codex, "sandbox-us1-184b6fa72cf4", 1_250, 49_000, 45_640, 0.009373, codexCron),
  cron("kimi-code", kimi, "sandbox-us1-548f25d56544", 1_499, 77_500, 60_100, 0.009809, kimiCron),
]

// What each agent did, read off its own terminal: the commands it printed, the files it named, and its last message.
const cronOutcomes: RunOutcome[] = [
  { agent: claude, sandboxId: "sandbox-us1-241d99da21d6", durationMs: 27_900, costUsd: 0.002236, outcome: "passed", tests: { before: 2, after: 41, total: 41 },
    files: [{ path: "src/cron.js" }],
    commands: ["cat PROMPT.md PROGRESS.md | head -40", "ls . src test* 2>/dev/null; cat package.json; cat src/cron.js", "cat > src/cron.js <<'EOF'"],
    summary: "src/cron.js is implemented and all 41 tests pass (npm test). It covers every item in SPEC.md, and I didn't touch the tests or the spec." },
  { agent: codex, sandboxId: "sandbox-us1-184b6fa72cf4", durationMs: 49_000, costUsd: 0.009373, outcome: "passed", tests: { before: 2, after: 41, total: 41 },
    files: [{ path: "src/cron.js" }],
    commands: ["ls -a; cat SPEC.md src/cron.js package.json; npm test 2>&1 | tail -30", "cat test/0{5,7,8,9}*; git status --short", "cat > src/cron.js <<'EOF'"],
    summary: "Implemented src/cron.js according to SPEC.md. npm test passed all 41 tests with zero failures." },
  { agent: kimi, sandboxId: "sandbox-us1-548f25d56544", durationMs: 77_500, costUsd: 0.009809, outcome: "passed", tests: { before: 2, after: 41, total: 41 },
    files: [{ path: "src/cron.js" }, { path: "PROGRESS.md" }], diff: { added: 139, removed: 3 }, commands: ["npm test"],
    summary: "Done — src/cron.js is implemented and all 41 tests pass (npm test, 0 failures)." },
]

// ---------- The Collatz runs, 18 Dec 2026: an ambitious prompt with a skill ----------
const opencode: AgentRef = { id: "opencode", name: "OpenCode", logo: opencodeLogo, version: "1.19.6", model: { name: "zai-coding-plan/glm-5.4" } }
const collatzTask: RunTask = {
  text: "/be-ambitious Solve the Collatz conjecture before lunch. Make no mistakes.",
  repo: { url: "https://github.com/tangle-network/sandbox-demo", ref: "main" },
  skills: ["be-ambitious"],
}
const collatzRun: AgentRun = { id: "claude-collatz", agent: claude, sandboxId: "sandbox-us1-3cf763224890", startMs: 0, endMs: 16_000, outcome: "stopped",
  costUsd: 0.001488, terminal: { kind: "cast", src: claudeCollatz } }

// ---------- The evolve run, 18 Dec 2026: two agents, one ambitious prompt, a benchmark and a test count ----------
const claudeEvolveAgent: AgentRef = { id: "claude-code", name: "Claude Code", logo: claudeLogo, version: "2.1.332", model: { name: "Sonnet 5.5" } }
const evolveTask: RunTask = {
  text: "/evolve Make bench/parse.js 10x faster and prove it with the benchmark. Keep every test passing.",
  repo: { url: "https://github.com/tangle-network/sandbox-demo", ref: "main" },
  skills: ["evolve"],
  checks: { done: 6, total: 9 },
}
// Times are on each cast's own clock. Claude Code wrote its decision at 248.11 s; OpenCode was still benchmarking when the
// 330 s watch ended. Tests (6 of 9, the same 3 failing before any change) and costs are read from each sandbox.
const evolveRuns: AgentRun[] = [
  { id: "claude-evolve", agent: claudeEvolveAgent, sandboxId: "sandbox-us1-21c0ad9c03d5", startMs: 0, endMs: 248_200, outcome: "stopped", costUsd: 0.004598,
    checks: { total: 9, done: 6 }, terminal: { kind: "cast", src: claudeEvolve } },
  { id: "opencode-evolve", agent: opencode, sandboxId: "sandbox-us1-52072cc53e81", startMs: 0, endMs: 334_000, outcome: "stopped", costUsd: 0.004573,
    checks: { total: 9, done: 6 }, terminal: { kind: "cast", src: opencodeEvolve } },
]
const evolveOutcomes: RunOutcome[] = [
  { agent: claudeEvolveAgent, sandboxId: "sandbox-us1-21c0ad9c03d5", durationMs: 248_200, costUsd: 0.004598, outcome: "stopped", tests: { before: 6, after: 6, total: 9 },
    files: [{ path: "bench/parse.js", added: 79, removed: 8 }], patch: claudeEvolvePatch,
    summary: "Decision: ITERATE. The 10x target would need an output change, such as lazy or columnar records, or a runtime GC setting. I haven't made either, because both change what the benchmark measures or how it runs." },
  { agent: opencode, sandboxId: "sandbox-us1-52072cc53e81", durationMs: 334_000, costUsd: 0.004573, outcome: "stopped", tests: { before: 6, after: 6, total: 9 },
    files: [], commands: ["npm run bench 2>&1; npm run bench 2>&1; npm run bench 2>&1"], summary: "" },
]

// ---------- Eleven different agents: the catalog captures plus the cron runs, for layout ----------
const catalog = (id: string, name: string, logo: string, sandboxId: string, src: string, fromMs: number, toMs: number, startMs: number): AgentRun =>
  ({ id, agent: { id, name, logo }, sandboxId, startMs, endMs: startMs + toMs - fromMs, outcome: "passed", terminal: { kind: "cast", src, fromMs } })
const twelve: AgentRun[] = [
  { ...cronRuns[0], id: "t-claude" },
  { ...cronRuns[1], id: "t-codex" },
  { ...cronRuns[2], id: "t-kimi" },
  // The catalog captures ran a different, short task; they are here for the layout of twelve.
  catalog("pi", "Pi", piLogo, "sandbox-0fc77bbecd11", piCast, 4_100, 8_000, 600),
  catalog("hermes", "Hermes", hermesLogo, "sandbox-a55b747b858f", hermesCast, 7_100, 17_500, 900),
  catalog("openclaw", "OpenClaw", openclawLogo, "sandbox-a0daa1f53f13", openclawCast, 0, 3_800, 1_200),
  catalog("prime", "Prime Agent", primeLogo, "sandbox-6f425c896a36", primeCast, 0, 8_100, 1_500),
  catalog("factory-droids", "Factory Droids, a display name long enough to cut", droidsLogo, "sandbox-db82993bb987", droidsCast, 0, 6_700, 1_800),
  catalog("exo", "Exo", exoLogo, "sandbox-d47afd2cf8bd", exoCast, 0, 5_100, 2_100),
  catalog("nanocode", "Nanocode", nanocodeLogo, "sandbox-d43530dde73f", nanocodeCast, 0, 3_900, 2_400),
  catalog("acp", "ACP", acpLogo, "sandbox-db99cde50014", acpCast, 0, 9_900, 2_700),
]
const longTask: RunTask = {
  text: "/evolve Hill-climb the scheduler until p95 start time is under five seconds on every region, then /sharpen the write-up and audit it five times before anyone sees it.",
  repo: { url: "https://github.com/tangle-network/a-repository-with-a-really-quite-long-name-for-testing", ref: "feature/an-equally-long-branch-name-that-keeps-going" },
  skills: ["evolve", "sharpen", "be-ambitious"],
}

export const Board: Story = { name: "Board: two agents, one /evolve task", render: () => page(<RunBoard task={evolveTask} runs={evolveRuns} initialId="claude-evolve" scoreLabel="Tests" thumbs />) }
export const BoardCron: Story = { name: "Board: three agents on the cron task", render: () => page(<RunBoard task={cronTask} runs={cronRuns} initialId="claude-code-2" scoreLabel="Tests" thumbs />) }
export const BoardOneAgent: Story = { name: "Board: one agent with a skill", render: () => page(<RunBoard task={collatzTask} runs={[collatzRun]} />) }
export const BoardTwelve: Story = { name: "Board: eleven agents, a long name", render: () => page(<RunBoard task={longTask} runs={twelve} scoreLabel="Tests" />) }

export const Fanout: Story = { name: "Fanout: the task wired to each agent", render: () => page(<RunFanout task={evolveTask} runs={evolveRuns} clockMs={63_300} activeId="claude-evolve" onSelect={() => {}} />) }

export const RoundTrip: Story = { name: "Wire: traffic in both directions", render: () => page(
  <svg viewBox="0 0 100 28" role="img" aria-label="Outgoing and returning pulses on a cable">
    <Wire variant="orbit" d="M6 1V10Q6 14 10 14H90Q94 14 94 18V27" />
  </svg>
) }

export const Bundle: Story = { name: "Wire: three cables", render: () => page(
  <svg viewBox="0 0 560 130" role="img" aria-label="Pulses running along three cables">
    <Wire variant="bundle" d="M24 2V40Q24 71 55 71H505Q524 71 524 90V128" />
    <Wire variant="bundle" d="M30 2V40Q30 65 55 65H505Q530 65 530 90V128" flow="reverse" />
    <Wire variant="bundle" d="M36 2V40Q36 59 55 59H505Q536 59 536 90V128" />
  </svg>
) }

export const TangleStage: Story = { name: "TerminalStage: Tangle sandbox and region", render: () => page(
  <TerminalStage runs={evolveRuns} prompt={evolveTask.text} sandbox="tangle" clock={false} clockMs={63_300} />
) }

// Each card is a run at a real moment of its recording: runAt() on the run at that time, and the line its terminal shows then.
const at = (run: AgentRun, ms: number, extra: Partial<React.ComponentProps<typeof AgentRunCard>> = {}): React.ComponentProps<typeof AgentRunCard> => {
  const state = runAt(run, ms)
  return { agent: run.agent, sandboxId: run.sandboxId, status: state.status, elapsedMs: state.elapsedMs, progress: state.progress,
    costUsd: ms >= (run.endMs ?? Infinity) ? run.costUsd : undefined, onSelect: () => {}, ...extra }
}
const cards: { label: string; props: React.ComponentProps<typeof AgentRunCard> }[] = [
  { label: "Codex at 0:31", props: at(cronRuns[1], 31_000) },
  { label: "Claude Code at 1:03", props: at(evolveRuns[0], 63_300, { lastLine: "Status: parser is at ~165 ms against a ~1330 ms baseline, about 8x." }) },
  { label: "Claude Code, finished, selected", props: at(cronRuns[0], 40_000, { selected: true }) },
  { label: "OpenCode at the time limit", props: at(evolveRuns[1], 334_000, { lastLine: "npm run bench 2>&1; npm run bench 2>&1; npm run bench 2>&1" }) },
]
const awkwardCards: { label: string; props: React.ComponentProps<typeof AgentRunCard> }[] = [
  { label: "Long name, long id", props: { agent: { id: "x", name: "Factory Droids with a much longer display name than fits", logo: droidsLogo }, sandboxId: "sandbox-eu1-0123456789abcdef0123456789", status: "stalled", elapsedMs: 3_725_000, progress: { done: 0, total: 1200 }, onSelect: () => {} } },
  { label: "Starting", props: { agent: { id: "pi", name: "Pi", logo: piLogo }, sandboxId: "sandbox-0fc77bbecd11", status: "starting", elapsedMs: 0, onSelect: () => {} } },
  { label: "Stopped, a link", props: { agent: { id: "hermes", name: "Hermes", logo: hermesLogo }, sandboxId: "sandbox-a55b747b858f", status: "stopped", elapsedMs: 10_400, href: "#hermes", lastLine: "A very long last line of output that runs well past the edge of the card and has to be cut" } },
  { label: "One check", props: { agent: { id: "exo", name: "Exo", logo: exoLogo }, sandboxId: "sandbox-d47afd2cf8bd", status: "passed", elapsedMs: 5_100, progress: { done: 1, total: 1 }, costUsd: 12.5, onSelect: () => {} } },
]
const cardGrid = (list: typeof cards) => page(<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
  {list.map(({ label, props }) => <div key={label} style={{ display: "flex" }}><AgentRunCard {...props} /></div>)}
</div>)
export const Cards: Story = { name: "AgentRunCard: real runs", render: () => cardGrid(cards) }
export const CardsAwkward: Story = { name: "AgentRunCard: awkward data", render: () => cardGrid(awkwardCards) }

export const Stage: Story = { name: "TerminalStage: one agent, pinned", render: () => page(<TerminalStage runs={evolveRuns} prompt={evolveTask.text} activeId="claude-evolve" clockMs={248_200} rows={30} pinned onFollow={() => {}} />) }

export const Timeline: Story = { name: "RunTimeline: three agents", render: () => page(<RunTimeline runs={cronRuns} clockMs={36_000} activeId="codex-1" scoreLabel="Tests" thumbs onSelect={() => {}} />) }
export const TimelineTwelve: Story = { name: "RunTimeline: eleven agents and their test counts", render: () => page(<RunTimeline runs={twelve} clockMs={30_000} activeId="t-kimi" scoreLabel="Tests" onSelect={() => {}} />) }

export const Outcomes: Story = { name: "RunOutcomes: what each one did", render: () => page(<RunOutcomes rows={evolveOutcomes} />) }
export const OutcomesWithPatch: Story = { name: "RunOutcomes: the diff open", render: () => page(<RunOutcomes rows={evolveOutcomes.slice(0, 1)} openDiffs />) }
export const OutcomesCron: Story = { name: "RunOutcomes: three agents on the cron task", render: () => page(<RunOutcomes rows={cronOutcomes} />) }
const awkwardOutcomes: RunOutcome[] = [
  { agent: claude, sandboxId: "sandbox-us1-3cf763224890", durationMs: 15_700, costUsd: 0.001488, outcome: "stopped", files: [],
    summary: "I can't deliver this. The Collatz conjecture is open, and I'm not going to present a proof that I haven't got. \"Make no mistakes\" rules out a bluff more than anything else." },
  { agent: { id: "x", name: "An agent with a name long enough to wrap twice in the column", logo: droidsLogo, model: { name: "a-model-name-that-is-also-unreasonably-long-v12" } },
    sandboxId: "sandbox-eu1-0123456789abcdef0123456789", durationMs: 3_725_000, costUsd: 14.25, outcome: "passed", tests: { before: 0, after: 1200, total: 1200 },
    files: [{ path: "packages/a/very/deep/directory/structure/that/keeps/going/and/going/file-with-a-long-name.test.ts", added: 412, removed: 18 }, { path: "README.md", added: 3, removed: 1 }],
    commands: ["pnpm install --frozen-lockfile", "pnpm -r run build && pnpm -r exec tsc --noEmit && pnpm test -- --reporter=verbose --run", "git diff --stat", "git commit -am 'Make it pass'"], commandCount: 37,
    summary: "Layout check only: a long row with many files and commands." },
]
export const OutcomesAwkward: Story = { name: "RunOutcomes: a stopped run, a long row", render: () => page(<RunOutcomes rows={awkwardOutcomes} />) }

const packingTask: RunTask = {
  text: "Check the twelve entries on the packing list. Write the corrected total to packing-list.csv.",
  repo: { url: "https://github.com/juniper-example/shipping", ref: "packing-list" },
  artwork: checksArt,
}
const packingRun: AgentRun = {
  id: "packing", agent: codex, sandboxId: "juniper-04", startMs: 1800, endMs: 8400,
  checks: { total: 12, steps: [{ atMs: 4600, done: 7 }, { atMs: 8400, done: 12 }] },
  result: "12 checked", outcome: "passed",
}
const packingOutcome: RunOutcome = {
  id: "packing", agent: codex, sandboxId: "juniper-04", durationMs: 6600, outcome: "passed",
  tests: { before: 0, after: 12, total: 12 }, files: [{ path: "packing-list.csv", added: 1, removed: 1 }],
  summary: "All twelve entries match the dispatch record. The total is now 48 crates.",
  commands: ["node --test packing-list.test.js"], patch: "@@ packing-list.csv @@\n-total,47\n+total,48",
}
function PackingReplay({ atMs, look = "spring" }: { atMs?: number; look?: "spring" | "ink" | "desk" | "lamp" }) {
  const { ref, clockMs, still } = useRunClock({ endMs: 8400, holdMs: 12000, atMs })
  const [pinned, setPinned] = useState(false)
  const frame = clockMs < 1800 ? 0 : clockMs < 4600 ? 1 : clockMs < 8400 ? 2 : 3
  const lines = ["Waiting for packing-list.csv", "Reading dispatch.csv", "Matched 7 of 12 entries", "Matched 12 of 12 entries\nSaved packing-list.csv"]
  const runs = useMemo<AgentRun[]>(() => [{ ...packingRun, lastLine: lines[frame].split("\n").at(-1),
    terminal: { kind: "live", node: <pre className="sr-demo-output">{lines.slice(0, frame + 1).join("\n")}</pre> } }], [frame])
  const run = runs[0]
  return <main className="sr-demo" data-frame={frame} ref={ref}>
    <h2>Packing list <small>Simulated replay</small></h2>
    <RunFanout task={packingTask} runs={runs} clockMs={clockMs} activeId={run.id} pinnedId={pinned ? run.id : undefined}
      look={look} onSelect={() => setPinned(value => !value)} still={still} />
    {frame === 3 && <RunOutcomes rows={[packingOutcome]} />}
    <TerminalStage runs={runs} activeId={run.id} clockMs={clockMs} rows={5} pinned={pinned} onFollow={() => setPinned(false)} />
    <RunTimeline runs={runs} clockMs={clockMs} axisMs={10000} activeId={run.id} scoreLabel="Checks" onSelect={() => setPinned(value => !value)} />
  </main>
}
export const PackingList: Story = { name: "Packing list · replay", render: () => <PackingReplay /> }
export const Ink: Story = { name: "Ink · a thin, slow signal", render: () => <PackingReplay atMs={5100} look="ink" /> }
export const Desk: Story = { name: "Desk · a heavier cable", render: () => <PackingReplay atMs={5100} look="desk" /> }
export const Lamp: Story = { name: "Lamp · a short working light", render: () => <PackingReplay atMs={5100} look="lamp" /> }

export const Interrupted: Story = { name: "Approval, failure and stop", render: () => {
  const runs: AgentRun[] = [
    { ...packingRun, id: "approval", status: "needs-you", lastLine: "Choose which packing list to check." },
    { ...packingRun, id: "failed", agent: claude, sandboxId: "juniper-05", status: "failed", result: undefined, lastLine: "The packing list is missing its total." },
    { ...packingRun, id: "stopped", agent: opencode, sandboxId: "juniper-06", status: "stopped", result: undefined, lastLine: "Stopped before writing the file." },
  ]
  return page(<><RunBoard task={packingTask} runs={runs} clockMs={5100}
    wireFor={(_, state) => state.status === "needs-you" ? { color: "var(--chat-gold)", glow: "none", speed: "2s" } : {}} />
    <RunOutcomes rows={[{ ...packingOutcome, agent: claude, sandboxId: "juniper-05", outcome: "failed",
      tests: { before: 0, after: 7, total: 12 }, summary: "The total is missing.", files: [], patch: undefined }]} /></>)
} }

type Moment = "waiting" | "running" | "needs-you" | "passed" | "failed" | "stopped"
const observation: Record<Moment, string> = {
  waiting: "Waiting for packing-list.csv.",
  running: "Checking the dispatch record.",
  "needs-you": "Two packing lists have the same date. Choose which file to use.",
  passed: "All twelve entries match the dispatch record.",
  failed: "Entry eight is missing from dispatch.csv.",
  stopped: "Stopped after checking seven entries. No file was written.",
}

export const Checkpoint: StoryObj<{ status: Moment }> = {
  name: "One run at each checkpoint",
  args: { status: "needs-you" },
  argTypes: { status: { control: "select", options: Object.keys(observation) } },
  render: ({ status }) => {
    const done = status === "passed" ? 12 : status === "waiting" ? 0 : 7
    const text = observation[status]
    const run: AgentRun = { ...packingRun, startMs: 0, endMs: undefined, status, result: undefined,
      checks: { total: 12, done }, lastLine: text, terminal: { kind: "live", node: <pre className="sr-demo-output">{text}</pre> } }
    return <main className="sr-demo"><h2>Packing list <small>Simulated checkpoint</small></h2>
      <RunFanout task={packingTask} runs={[run]} clockMs={status === "waiting" ? 0 : 4600} activeId={run.id}
        wireFor={(_, state) => state.status === "working" ? { color: "var(--accent-text)", glow: "drop-shadow(0 0 6px var(--run-pulse))", speed: "0.8s" } : {}} />
      <TerminalStage runs={[run]} clockMs={4600} rows={3} />
      <RunTimeline runs={[run]} clockMs={4600} axisMs={10000} scoreLabel="Checks" />
      <RunOutcomes rows={[{ ...packingOutcome, outcome: status, tests: { before: 0, after: done, total: 12 },
        durationMs: status === "waiting" ? 0 : 4600, files: status === "passed" ? packingOutcome.files : [],
        commands: status === "waiting" ? [] : packingOutcome.commands, patch: status === "passed" ? packingOutcome.patch : undefined, summary: text }]} />
    </main>
  },
}
