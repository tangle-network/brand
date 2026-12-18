import type { Meta, StoryObj } from "@storybook/react"
import "../../styles/marketing.css"
import { CodeRunPanel, type CodeRunAgent } from "./index"
// Real runs on production Tangle, 18 Dec 2026. Each program is shown exactly as it ran, beside its own recording.
// The TypeScript programs printed the watch link shown under the terminal. The Python program ran on the Python SDK
// branch that adds the agent terminal; it prints no watch link, so its row is not drawn.
import claudeCast from "../../../fixtures/story/code/hero-claude.cast?url"
import claudePyCast from "../../../fixtures/story/code/hero-claude-python.cast?url"
import opencodeCast from "../../../fixtures/story/code/hero-opencode.cast?url"
import claudeTs from "../../../fixtures/story/code/hero-claude.ts.txt?raw"
import claudePy from "../../../fixtures/story/code/hero-claude.py.txt?raw"
import opencodeTs from "../../../fixtures/story/code/hero-opencode.ts.txt?raw"
import claudeLogo from "../../../fixtures/marketing/logos/claude-code.svg?url"
import opencodeLogo from "../../../fixtures/marketing/logos/opencode.svg?url"

const meta: Meta<typeof CodeRunPanel> = { title: "Story/Code run panel", component: CodeRunPanel, parameters: { layout: "padded" } }
export default meta
type Story = StoryObj<typeof CodeRunPanel>

const install = { typescript: "npm install @tangle-network/sandbox @tangle-network/agent-interface", python: "pip install tangle-sandbox" }
// Lines light as the recording reaches the output they cause: setup until the link prints, the link, the live terminal, the delete.
const steps = (linkMs: number, endMs: number) => [
  { lines: [1, 13] as [number, number], atMs: 0 },
  { lines: [15, 19] as [number, number], atMs: linkMs - 1500 },
  { lines: [20, 22] as [number, number], atMs: linkMs },
  { lines: [23, 26] as [number, number], atMs: linkMs + 900 },
  { lines: [27, 31] as [number, number], atMs: endMs - 400 },
]

const claude: CodeRunAgent = {
  agent: { id: "claude-code", name: "Claude Code", logo: claudeLogo, model: { name: "claude-opus-5-5" } },
  programs: {
    typescript: { source: claudeTs, filename: "hero.ts", terminal: { kind: "cast", src: claudeCast }, durationMs: 104727, steps: steps(3047, 104727),
      watch: { url: "https://sandbox.tangle.tools/dashboard/sandbox/sandbox-us1-cca0dd23dd82?interactive=watch-1797627981802&incarnationId=e3d83d06-ea0a-498d-b816-9876ec86bae4" } },
    python: { source: claudePy, filename: "hero.py", terminal: { kind: "cast", src: claudePyCast }, durationMs: 155802 },
  },
}
const opencode: CodeRunAgent = {
  agent: { id: "opencode", name: "OpenCode", logo: opencodeLogo, model: { name: "zai-coding-plan/glm-5.4" } },
  programs: {
    typescript: { source: opencodeTs, filename: "hero.ts", terminal: { kind: "cast", src: opencodeCast }, durationMs: 109269, steps: steps(6437, 109269),
      watch: { url: "https://sandbox.tangle.tools/dashboard/sandbox/sandbox-us1-7fc2bdb37b4c?interactive=watch-1797628102790&incarnationId=71c6df71-2450-410c-abd2-80e6cd3078f1" } },
  },
}

/** Pick an agent: the program, the lines that differ and the run all change with it. */
export const RealRuns: Story = { args: { agents: [claude, opencode], install } }

/** Awkward data: one agent with nothing to pick; a run that failed (OpenCode's model name was refused); a long name. */
export const OneAgent: Story = { args: { agents: [claude], install, initialLanguage: "python" } }
export const FailedRun: Story = { args: { agents: [opencode, claude], install } }
export const LongNames: Story = {
  args: {
    install,
    agents: [
      { ...claude, agent: { ...claude.agent, name: "Claude Code with a very long profile name for one customer's agent", model: { name: "claude-opus-5-5 on the customer's own plan login" } } },
      opencode,
    ],
  },
}
