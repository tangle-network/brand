import { expect, userEvent, within } from "storybook/test"
import type { Meta, StoryObj } from "@storybook/react"
import "../styles/marketing.css"
import { CliPlayground, HarnessStrip, Section, UseCaseCards, type ExampleRun, type Harness, type HarnessCapture, type UseCase } from "./index"
// Real recordings: interactive `tangle agent prompt` sessions in one production sandbox, 2026-11-14,
// with the guest VM's address in the tmux title replaced. Development fixtures only, never product data.
import codexCast from "../../fixtures/marketing/codex.cast?url"
import opencodeCast from "../../fixtures/marketing/opencode.cast?url"
import piCast from "../../fixtures/marketing/pi.cast?url"
import commandRecord from "../../fixtures/marketing/run-code.json"
import fixRecord from "../../fixtures/marketing/fix-and-commit.json"

const meta: Meta = { title: "Marketing/Harness showcase", parameters: {
  layout: "fullscreen",
  viewport: { options: {
    desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
    phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
  } },
} }
export default meta
type Story = StoryObj

const task = "Reply without tools using at least 60 characters: confirm you received this task in an interactive session and can accept a follow-up."
const followUp = "Reply without tools using at least 60 characters: confirm this follow-up arrived in the same interactive session and you are ready for another task."
const capture = (url: string, recordedAt: string, harnessVersion: string, durationMs: number): HarnessCapture =>
  ({ url, ok: true, recordedAt, sandboxId: "sandbox-e6316a96d0db", harnessVersion, cliVersion: "0.22.120", durationMs })
// IDs and launch destinations from https://sandbox.tangle.tools/harnesses.json.
// Keep the story offline. A local command remains useful for tools without a hosted launch link.
const harness = (id: string, name: string, description: string, command: string, launch = false): Harness => ({
  id, name, description, command, launchHref: launch ? `https://sandbox.tangle.tools/dashboard/new?harness=${id}` : null,
})
const harnesses: Harness[] = [
  harness("goose", "Goose", "Extend with MCP tools", "goose session"),
  harness("claude-code", "Claude Code", "Anthropic’s coding agent", "claude", true),
  { ...harness("codex", "Codex", "OpenAI’s coding agent", "codex", true), capture: capture(codexCast, "2026-11-14T09:08:10Z", "0.164.0", 132650), inputs: [task, followUp] },
  { ...harness("opencode", "OpenCode", "Code with any provider", "opencode", true), capture: capture(opencodeCast, "2026-11-14T09:19:16Z", "1.19.4", 157881), inputs: [task] },
  { ...harness("pi", "Pi", "Scriptable coding tools", "pi", true), capture: capture(piCast, "2026-11-14T09:19:24Z", "1.5.0", 149659), inputs: [task] },
  harness("gemini", "Gemini CLI", "Google’s terminal agent", "gemini"),
  harness("github-copilot", "GitHub Copilot", "GitHub’s terminal agent", "copilot"),
  harness("qwen-code", "Qwen Code", "Code with Qwen models", "qwen"),
  harness("deepseek-harness", "DeepSeek Harness", "A plugin-based agent", "dsh web"),
  harness("kimi-code", "Kimi Code", "Moonshot’s coding agent", "kimi", true),
  harness("hermes", "Hermes", "An agent that learns skills", "hermes", true),
  harness("openclaw", "OpenClaw", "A personal AI assistant", "openclaw tui", true),
  harness("prime", "Prime Agent", "Code and run experiments", "prime-agent", true),
  harness("amp", "Amp", "Sourcegraph’s coding agent", "amp"),
  harness("factory-droids", "Factory Droid", "Factory’s coding agent", "droid", true),
  { ...harness("nanoclaw", "NanoClaw", "Runs in a local container", "ncl --help"), setupCommand: "ncl --help" },
  harness("nanocode", "NanoCode", "A minimal coding agent", "nanocode"),
  harness("exo", "Exo", "A terminal coding agent", "exo --help", true),
  harness("acp", "ACP", "Connect an editor to an agent", "codex-acp"),
  harness("cursor", "Cursor", "Cursor’s terminal agent", "agent"),
  harness("grok", "Grok", "Code with Grok", "grok"),
]

type RunRecord = { run: { id: string; recordedAt: string; exitCode: number; costUsd: number | null; sdk: Record<string, string> }; source: { sha256: string }; events: NonNullable<ExampleRun["events"]> }
const run = (record: RunRecord): ExampleRun => ({
  url: "", runId: record.run.id, recordedAt: record.run.recordedAt, sha: record.source.sha256, sdk: record.run.sdk["@tangle-network/sandbox"],
  costUsd: record.run.costUsd, exitCode: record.run.exitCode, events: record.events,
  ms: Math.max(0, ...record.events.map((event) => event.atMs + (event.durationMs ?? 0))),
})
const cases: UseCase[] = [
  { slug: "run-code", title: "Run a command in a sandbox", run: run(commandRecord as RunRecord), lead: "Command exited with code 0",
    templateHref: "https://tangle.tools/?example=sandboxes/run-code#quickstart", links: [{ label: "Run record", href: "https://github.com/tangle-network/brand/blob/main/packages/ui/fixtures/marketing/run-code.json" }] },
  { slug: "fix-and-commit", title: "Fix a failing test and commit", run: run(fixRecord as RunRecord), lead: "Fix committed",
    templateHref: "https://tangle.tools/?example=sandboxes/fix-and-commit#quickstart", links: [{ label: "Run record", href: "https://github.com/tangle-network/brand/blob/main/packages/ui/fixtures/marketing/fix-and-commit.json" }] },
]

export const Showcase: Story = {
  render: () => <main>
    <Section id="agents" heading="Choose a coding agent">
      <HarnessStrip harnesses={harnesses} hrefTemplate="https://sandbox.tangle.tools/dashboard/new?harness={id}" />
    </Section>
    <Section id="cli" heading="The tangle CLI.">
      <CliPlayground
        commands={[
          { label: "Prompt Pi in a sandbox", command: `tangle agent prompt sandbox-e6316a96d0db "…" --interactive --harness pi`, cast: piCast },
          { label: "Prompt Codex in a sandbox", command: `tangle agent prompt sandbox-e6316a96d0db "…" --interactive --harness codex`, cast: codexCast },
        ]}
        login={{ command: "tangle login", href: "https://sandbox.tangle.tools/login", note: "Opens sign-in. This page runs no shell." }}
      />
    </Section>
    <Section id="use-cases" heading="Recorded runs you can start from.">
      <UseCaseCards cases={cases} />
    </Section>
  </main>,
}

const choose = (name: RegExp): Story => ({
  render: () => <Section id="agents" heading="Choose a coding agent"><HarnessStrip harnesses={harnesses} /></Section>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tile = canvas.getByRole("button", { name })
    tile.focus()
    await userEvent.keyboard("{Enter}")
    await expect(tile).toHaveAttribute("aria-expanded", "true")
  },
})
export const Selected = choose(/^Goose/)
export const RecordedSession = choose(/^Codex/)
export const HostedLaunch = choose(/^Claude Code/)
