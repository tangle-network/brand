import type { Meta, StoryObj } from "@storybook/react"
import "../../styles/marketing.css"
import { CodeRunPanel, ProgramEditor, type CodeRunAgent } from "./index"
// Real runs on production Tangle, 18 Dec 2026. Each program is shown exactly as it ran, beside its own recording, and
// printed the watch link shown under the terminal. Python waits for the released terminal attach in the Python SDK.
import claudeCast from "../../../fixtures/story/code/hero-claude.cast?url"
import failedCast from "../../../fixtures/story/code/failed-opencode.cast?url"
import claudeTs from "../../../fixtures/story/code/hero-claude.ts.txt?raw"
import failedTs from "../../../fixtures/story/code/failed-opencode.ts.txt?raw"
import claudeLogo from "../../../fixtures/marketing/logos/claude-code.svg?url"
import opencodeLogo from "../../../fixtures/marketing/logos/opencode.svg?url"

const meta: Meta<typeof CodeRunPanel> = { title: "Story/Code run panel", component: CodeRunPanel, parameters: { layout: "padded" } }
export default meta
type Story = StoryObj<typeof CodeRunPanel>

const install = { typescript: "npm install @tangle-network/sandbox @tangle-network/agent-interface" }

// Claude Code: the program lights in step with the recording: the box (1-23), the start (24-34), the link it prints (35-38),
// the live terminal until the screen goes still (39-50), the delete (51-55). The banner in the recording reads Sonnet 5.5.
const claude: CodeRunAgent = {
  agent: { id: "claude-code", name: "Claude Code", logo: claudeLogo, model: { name: "Sonnet 5.5" } },
  programs: {
    typescript: { source: claudeTs, filename: "hero-claude.ts", sandboxId: "sandbox-us1-5960ee14f45d", terminal: { kind: "cast", src: claudeCast }, durationMs: 311047,
      steps: [
        { lines: [1, 23], atMs: 0 }, { lines: [24, 34], atMs: 4900 }, { lines: [35, 38], atMs: 6462 },
        { lines: [39, 50], atMs: 7400 }, { lines: [51, 55], atMs: 310600 },
      ],
      watch: { url: "https://sandbox.tangle.tools/dashboard/sandbox/sandbox-us1-5960ee14f45d?interactive=watch-1797630718638&incarnationId=362a9435-4da0-4c7a-8389-77199068240e" } },
  },
}
const REAL: CodeRunAgent[] = [claude]

// A run that failed: OpenCode with a model name its provider did not have. Kept here only; it is never a site fixture.
const failed: CodeRunAgent = {
  agent: { id: "opencode", name: "OpenCode", logo: opencodeLogo, model: { name: "zai-coding-plan/glm-5.4" } },
  programs: {
    typescript: { source: failedTs, filename: "hero.ts", terminal: { kind: "cast", src: failedCast }, durationMs: 109269,
      watch: { url: "https://sandbox.tangle.tools/dashboard/sandbox/sandbox-us1-7fc2bdb37b4c?interactive=watch-1797628102790&incarnationId=71c6df71-2450-410c-abd2-80e6cd3078f1" } },
  },
}

/** Pick an agent: the program, the lines that differ and the run all change with it. */
export const RealRuns: Story = { args: { agents: REAL, install } }

/** Timings from hero-claude.cast. Switching examples keeps the result with its own run. */
export const WithResult: Story = {
  args: { agents: [{
    ...claude,
    result: <dl style={{ display: "grid", gridTemplateColumns: "1fr auto", margin: 16, gap: 6 }}>
      <dt>Watch link printed</dt><dd>6.46 s</dd>
      <dt>First terminal frame</dt><dd>8.35 s</dd>
    </dl>,
  }, failed], install },
}

export const Program: Story = {
  name: "ProgramEditor: open at the sandbox call",
  render: () => <ProgramEditor programs={{ typescript: {
    source: claudeTs, filename: "hero-claude.ts", focusLine: claudeTs.split("\n").findIndex(line => line.includes("new Sandbox")) + 1,
  } }} />,
}

/** Awkward data: one agent with nothing to pick; a long name. */
export const OneAgent: Story = { args: { agents: [claude], install } }
/** A run that failed. Storybook only: the site and the product hero never show it. */
export const FailedRun: Story = { args: { agents: [failed], install } }
export const LongNames: Story = {
  args: {
    install,
    agents: [
      { ...claude, agent: { ...claude.agent, name: "Claude Code with a very long profile name for one customer's agent", model: { name: "Sonnet 5.5 on the customer's own plan login" } } },
      ...REAL.slice(1),
    ],
  },
}
