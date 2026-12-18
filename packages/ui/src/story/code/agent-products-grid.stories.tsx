import type { Meta, StoryObj } from "@storybook/react"
import { AgentProductsGrid, type ProductRun } from "./index"
// Real runs on production Tangle, 18 Dec 2026: one prompt sent to four sandboxes at once with the TypeScript SDK
// (create, streamPrompt, fs.read, getSpendCap, delete). Three Claude Code runs each wrote a version of the site,
// shown here as each wrote it, in a frame that runs no scripts. The OpenCode run failed: its provider refused the model name.
import record from "../../../fixtures/story/code/midnight-broth.json"
import claudeLogo from "../../../fixtures/marketing/logos/claude-code.svg?url"
import opencodeLogo from "../../../fixtures/marketing/logos/opencode.svg?url"

const meta: Meta<typeof AgentProductsGrid> = { title: "Story/Agent products grid", component: AgentProductsGrid, parameters: { layout: "padded" } }
export default meta
type Story = StoryObj<typeof AgentProductsGrid>

type Recorded = { id: string; harness: string; sandboxId: string; startMs: number; endMs: number; outcome: "done" | "failed"; lines: { atMs: number; text: string }[]; machineUsd: number; error?: string | null; html?: string }
const agents = {
  "claude-code": { id: "claude-code", name: "Claude Code", logo: claudeLogo, model: { name: "claude-sonnet-5-5" } },
  opencode: { id: "opencode", name: "OpenCode", logo: opencodeLogo, model: { name: "zai-coding-plan/glm-5.4" } },
}
const runs: ProductRun[] = (record.runs as Recorded[]).map((run) => ({
  id: run.id, agent: agents[run.harness as keyof typeof agents], sandboxId: run.sandboxId, startMs: run.startMs, endMs: run.endMs,
  outcome: run.outcome, lines: run.lines, error: run.error ?? undefined,
  result: run.html ? { html: run.html, title: `Midnight Broth, ${run.id}` } : undefined,
  bill: { machineUsd: run.machineUsd, modelNote: run.harness === "claude-code" ? "on the Claude plan" : "on the GLM plan" },
}))

/** One prompt, four sandboxes: each writes its own version of the site; a finished one bursts, a failed one shakes. */
export const OnePromptFourVersions: Story = { args: { prompt: record.prompt, runs, speed: 2 } }

/** Awkward data: one run only. */
export const OneRun: Story = { args: { prompt: record.prompt, runs: runs.slice(0, 1), speed: 2 } }

/** Awkward data: twelve customers with long names. The four real runs repeat to fill the grid. */
export const TwelveCustomers: Story = {
  args: {
    speed: 2,
    runs: Array.from({ length: 12 }, (_, i) => {
      const run = runs[i % runs.length]
      return { ...run, id: `${run.id}-${i}`, label: i % 5 === 0 ? `Customer ${String(i + 1).padStart(2, "0")}: Northwind Hospitality Group, late-night venues` : `Customer ${String(i + 1).padStart(2, "0")}`,
        prompt: record.prompt, startMs: run.startMs + i * 900, endMs: run.endMs + i * 900 }
    }),
  },
}

/** Awkward data: every run failed. */
export const AllFailed: Story = { args: { prompt: record.prompt, runs: runs.filter((run) => run.outcome === "failed") } }
