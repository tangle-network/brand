import type { Meta, StoryObj } from "@storybook/react"
import { AgentProductsGrid, type ProductRun } from "./index"
// Real runs on production Tangle, 18 Dec 2026: one prompt sent to a sandbox per agent at once with the TypeScript SDK
// (create, streamPrompt, fs.read, getSpendCap, delete). Each card shows that agent's own words and tool calls as they
// arrived and the site it wrote, in a frame that runs no scripts.
import record from "../../../fixtures/story/code/midnight-broth.json"
// A real run that failed (OpenCode, with a model name its provider did not have). Storybook only, never a site fixture.
import failedRecord from "../../../fixtures/story/code/failed-broth.json"
import claudeLogo from "../../../fixtures/marketing/logos/claude-code.svg?url"
import opencodeLogo from "../../../fixtures/marketing/logos/opencode.svg?url"
import hermesLogo from "../../../fixtures/marketing/logos/hermes.png?url"
import kimiLogo from "../../../fixtures/marketing/logos/kimi-code.png?url"
import codexLogo from "../../../fixtures/marketing/logos/codex.png?url"

const meta: Meta<typeof AgentProductsGrid> = { title: "Story/Agent products grid", component: AgentProductsGrid, parameters: { layout: "padded" } }
export default meta
type Story = StoryObj<typeof AgentProductsGrid>

type Recorded = { id: string; harness: string; sandboxId: string; startMs: number; endMs: number; outcome: "done" | "failed"; lines: { atMs: number; text: string }[]; machineUsd: number; error?: string | null; html?: string | null }
const agents: Record<string, ProductRun["agent"]> = {
  "claude-code": { id: "claude-code", name: "Claude Code", logo: claudeLogo, model: { name: "claude-sonnet-5-5" } },
  codex: { id: "codex", name: "Codex", logo: codexLogo },
  "kimi-code": { id: "kimi-code", name: "Kimi Code", logo: kimiLogo, model: { name: "glm-5.4" } },
  hermes: { id: "hermes", name: "Hermes", logo: hermesLogo, model: { name: "glm-5.4" } },
  opencode: { id: "opencode", name: "OpenCode", logo: opencodeLogo, model: { name: "glm-5.4" } },
}
const plan: Record<string, string> = { "claude-code": "on the Claude plan", codex: "on the ChatGPT plan" }
const toRun = (run: Recorded): ProductRun => ({
  id: run.id, agent: agents[run.harness] ?? agents["claude-code"], sandboxId: run.sandboxId, startMs: run.startMs, endMs: run.endMs,
  outcome: run.outcome, lines: run.lines, error: run.error ?? undefined,
  result: run.html ? { html: run.html, title: `Midnight Broth by ${agents[run.harness]?.name ?? run.harness}` } : undefined,
  bill: { machineUsd: run.machineUsd, modelNote: plan[run.harness] ?? "on the GLM plan" },
})
const runs = (record.runs as Recorded[]).map(toRun)

/** One prompt, one sandbox per agent: each writes its own version of the site, and a finished one bursts. */
export const OnePromptFourVersions: Story = { args: { prompt: record.prompt, runs, speed: 2 } }

/** Awkward data: one run only. */
export const OneRun: Story = { args: { prompt: record.prompt, runs: runs.slice(0, 1), speed: 2 } }

/** Awkward data: twelve customers with long names. The real runs repeat to fill the grid. */
export const TwelveCustomers: Story = {
  args: {
    speed: 2,
    runs: Array.from({ length: 12 }, (_, i) => {
      const run = runs[i % runs.length]
      return { ...run, id: `${run.id}-${i}`, label: i % 5 === 0 ? `Customer ${String(i + 1).padStart(2, "0")}: Northwind Hospitality Group, late-night venues` : `Customer ${String(i + 1).padStart(2, "0")}`,
        prompt: record.prompt, startMs: (run.startMs ?? 0) + i * 900, endMs: (run.endMs ?? 0) + i * 900 }
    }),
  },
}

/** Awkward data: every run failed. */
export const AllFailed: Story = { args: { prompt: failedRecord.prompt, runs: (failedRecord.runs as Recorded[]).map(toRun) } }
