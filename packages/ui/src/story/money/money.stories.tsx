import type { Meta, StoryObj } from "@storybook/react"
import "../../styles/marketing.css"
import "./money.css"
import { TerminalReplay } from "../../marketing/terminal-replay"
import { CapBill, PaintingStage, PriceDay, type CapCall, type CapCharge, type CapMachine, type PriceRow } from "./index"
// Prices for 2 vCPU and 4 GB, read from each provider's public price page on 18 Dec 2026; Tangle's from
// https://sandbox.tangle.tools/v1/pricing/sandboxes. Providers that list a lower price for this machine are left out of the data.
// The cap run is the production test of one $1.00 key on 14 Dec 2026 (tangle-website src/components/home/runs/cap-run.json).
// The three agents are real recordings of Claude Code and OpenCode in three sandboxes on 18 Dec 2026, each started by the
// TypeScript SDK with box.session(id).interactive().start() and attach(), with the run's home path shortened in the first line.
import capRun from "../../../fixtures/story/money/cap-run.json"
import tangle from "../../../fixtures/story/money/logos/tangle-knot.svg?url"
import claudeCast1 from "../../../fixtures/story/money/agents/claude-code-1.cast?url"
import claudeCast2 from "../../../fixtures/story/money/agents/claude-code-2.cast?url"
import opencodeCast from "../../../fixtures/story/money/agents/opencode.cast?url"
import opencodeLogo from "../../../fixtures/marketing/logos/opencode.svg?url"
import northflank from "../../../fixtures/story/money/logos/northflank.png?url"
import morph from "../../../fixtures/story/money/logos/morph.png?url"
import novita from "../../../fixtures/story/money/logos/novita.png?url"
import freestyle from "../../../fixtures/story/money/logos/freestyle.png?url"
import e2b from "../../../fixtures/story/money/logos/e2b.svg?url"
import daytona from "../../../fixtures/story/money/logos/daytona.png?url"
import blaxel from "../../../fixtures/story/money/logos/blaxel.svg?url"
import modal from "../../../fixtures/story/money/logos/modal.svg?url"
import vercel from "../../../fixtures/story/money/logos/vercel.svg?url"
import switchyard from "../../../fixtures/story/money/paintings/company-switchyard.webp?url"
import workshop from "../../../fixtures/story/money/paintings/router-workshop.webp?url"
import openai from "../../../fixtures/story/money/logos/openai.svg?url"
import claudeCode from "../../../fixtures/marketing/logos/claude-code.svg?url"

const meta: Meta = { title: "Story/Money", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

const page = (children: React.ReactNode) => (
  <main style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 16px 64px", boxSizing: "border-box" }}>{children}</main>
)

const prices: PriceRow[] = [
  { name: "Tangle", logo: tangle, hourlyUsd: 0.050563, ours: true },
  { name: "Northflank", logo: northflank, hourlyUsd: 0.06667 },
  { name: "Morph", logo: morph, hourlyUsd: 0.1 },
  { name: "Novita", logo: novita, hourlyUsd: 0.11664 },
  { name: "Freestyle", logo: freestyle, hourlyUsd: 0.13224 },
  { name: "CodeSandbox", hourlyUsd: 0.1486 },
  { name: "E2B", logo: e2b, hourlyUsd: 0.1656 },
  { name: "Daytona", logo: daytona, hourlyUsd: 0.1656 },
  { name: "Blaxel", logo: blaxel, hourlyUsd: 0.1656 },
  { name: "Modal", logo: modal, hourlyUsd: 0.238032 },
  { name: "Vercel Sandbox", logo: vercel, hourlyUsd: 0.3408 },
]

type Run = typeof capRun
const charges: CapCharge[] = (capRun as Run).charges.map((c) => ({ atMs: c.tMs, usd: c.usd, kind: c.type === "compute" ? "machine" : "model" }))
// Each call holds its own final charge against the cap while it runs.
const calls: CapCall[] = [...(capRun as Run).requests].sort((a, b) => a.i - b.i)
  .map((r) => ({ startMs: r.startMs, endMs: r.endMs, charged: r.state !== "refused", holdUsd: r.usd }))
const machines: CapMachine[] = (capRun as Run).machines.map((m) => ({ stopMs: m.stopMs, stoppedBy: "cap" }))
const gpt = { name: "gpt-6.2-sol", logo: openai }

const six = ["Tangle", "E2B", "Daytona", "Modal", "Northflank", "Vercel Sandbox"]

/** One machine for a day: Tangle and five providers people compare us with. */
export const PriceDayOnPainting: Story = {
  name: "PriceDay",
  render: () => page(<PaintingStage painting={{ src: switchyard, focus: [4, 92], zoom: 1.5 }}>
    <PriceDay machine={{ cpu: 2, memoryGb: 4 }} rows={prices.filter((row) => six.includes(row.name))} />
  </PaintingStage>),
}

/**
 * Awkward data: one rival with a long name and no logo, Tangle's two machine kinds, and a provider cheaper than Tangle
 * (passed in on purpose; the component draws every row it is given). Then all eleven rows cut to the cheapest three
 * with `max`, and Tangle alone.
 */
export const PriceDayAwkward: Story = {
  name: "PriceDay, awkward data",
  render: () => page(<div style={{ display: "grid", gap: 32 }}>
    <PriceDay machine={{ cpu: 2, memoryGb: 4 }} rows={[
      { name: "Tangle, shared cores", logo: tangle, hourlyUsd: 0.050563, ours: true },
      { name: "Tangle, dedicated cores", logo: tangle, hourlyUsd: 0.092272, ours: true },
      { name: "Upstash Box", hourlyUsd: 0.0111 },
      { name: "Vercel Sandbox, both cores busy all day on the Pro plan", logo: vercel, hourlyUsd: 0.3408 },
    ]} />
    <PriceDay machine={{ cpu: 2, memoryGb: 4 }} rows={prices} max={3} />
    <PriceDay machine={{ cpu: 2, memoryGb: 4 }} rows={[{ name: "Tangle", logo: tangle, hourlyUsd: 0.050563, ours: true }]} />
  </div>),
}

/** The production cap test: 50 model calls and 10 machines on one key with a $1.00 cap. */
export const CapBillOnPainting: Story = {
  name: "CapBill",
  render: () => page(<PaintingStage painting={{ src: switchyard, focus: [64, 40], zoom: 1.9 }}>
    <CapBill capUsd={(capRun as Run).capUsd} charges={charges} calls={calls} machines={machines} model={gpt} />
  </PaintingStage>),
}

const claude = { name: "Claude Code", logo: claudeCode }
const opencode = { name: "OpenCode", logo: opencodeLogo }
const thumb = (src: string, stopMs: number) => (ms: number) => <TerminalReplay src={src} positionMs={Math.min(ms, stopMs)} title="Agent terminal" />
// Three real sandboxes, each capped at $0.50 at create; the bill shows the three caps together. Times are from each recording's
// own start, and each machine charge is that sandbox's spend read with getSpendCap() before it was deleted.
const agentMachines: CapMachine[] = [
  { id: "sandbox-us1-3cf763224890", startMs: 0, stopMs: 155_847, stoppedBy: "user", mark: claude, terminal: thumb(claudeCast1, 155_847) },
  { id: "sandbox-us1-ff4829d59cd9", startMs: 263_000, stopMs: 419_833, stoppedBy: "user", mark: claude, terminal: thumb(claudeCast2, 156_833) },
  { id: "sandbox-us1-004e312f02d8", startMs: 263_000, stopMs: 422_069, stoppedBy: "user", mark: opencode, terminal: thumb(opencodeCast, 159_069) },
]
const agentCharges: CapCharge[] = [
  { atMs: 155_847, kind: "machine", usd: 0.001488429, mark: claude, machineId: "sandbox-us1-3cf763224890" },
  { atMs: 419_833, kind: "machine", usd: 0.001767694, mark: claude, machineId: "sandbox-us1-ff4829d59cd9" },
  { atMs: 422_069, kind: "machine", usd: 0.001757553, mark: opencode, machineId: "sandbox-us1-004e312f02d8" },
]

/** Three coding agents in three sandboxes, each with its own start, stop and live terminal. */
export const CapBillAgents: Story = {
  name: "CapBill, three agents",
  render: () => page(<PaintingStage painting={{ src: workshop, focus: [50, 40] }}>
    <CapBill capUsd={1.5} charges={agentCharges} machines={agentMachines} />
  </PaintingStage>),
}

const longAgent = { name: "Claude Code on the overnight dependency upgrade for the billing service", logo: claudeCode }

/**
 * Awkward data: one agent with a long name in one machine; twelve calls where the first takes the whole cap and the
 * other eleven are refused; then the live numbers a product passes from the spend cap, with no history.
 */
export const CapBillAwkward: Story = {
  name: "CapBill, awkward data",
  render: () => page(<div style={{ display: "grid", gap: 32 }}>
    <CapBill capUsd={0.05} model={gpt}
      machines={[{ stopMs: 61_000, stoppedBy: "done", mark: longAgent }]}
      calls={Array.from({ length: 12 }, (_, k) => ({ startMs: 1_000 + k * 40, endMs: k === 0 ? 30_000 : 1_400 + k * 300, charged: k === 0, holdUsd: k === 0 ? 0.04347022 : undefined }))}
      charges={[
        { atMs: 20_000, kind: "machine", usd: 0.000421375, mark: longAgent },
        { atMs: 30_000, kind: "model", usd: 0.04347022, mark: longAgent },
        { atMs: 50_000, kind: "machine", usd: 0.000421375, mark: longAgent },
      ]} />
    <CapBill capUsd={1} charges={[]} spend={{ spentUsd: 0.412734, heldUsd: 0.05 }} machines={[{ mark: longAgent }]} />
  </div>),
}

/** The stage on its own, with each tone, and a component that is narrower than the stage. */
export const PaintingStageTones: Story = {
  name: "PaintingStage",
  render: () => page(<div style={{ display: "grid", gap: 32 }}>
    <PaintingStage painting={{ src: workshop, focus: [50, 40] }}>
      <PriceDay machine={{ cpu: 2, memoryGb: 4 }} rows={prices.slice(0, 3)} />
    </PaintingStage>
    <PaintingStage painting={{ src: switchyard, focus: [80, 20], zoom: 1.2 }} tone="day" blur={8}>
      <div style={{ maxWidth: 420, margin: "0 auto", padding: 24, borderRadius: 16, background: "#06070d", color: "#eeeef0", font: "500 14px/1.6 var(--font-mono)" }}>
        <span style={{ color: "#b1a9ff" }}>$</span> npm install @tangle-network/sandbox
      </div>
    </PaintingStage>
  </div>),
}
