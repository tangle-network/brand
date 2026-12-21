import type { Meta, StoryObj } from '@storybook/react'
import { ContextMeter, type ContextWindowReading } from './context-meter'

const meta: Meta<typeof ContextMeter> = {
  title: 'Chat/ContextMeter',
  component: ContextMeter,
  parameters: { layout: 'padded' },
}

export default meta
type Story = StoryObj<typeof ContextMeter>

const estimate = 'about 4 characters a token'

/** An answer's byline as a chat shows it, with the meter at its end. */
function Byline({ model, runner, at, reading, open }: { model: string; runner: string; at: string; reading: ContextWindowReading; open?: boolean }) {
  return (
    <div className="flex min-h-[26rem] max-w-2xl flex-col gap-2">
      <p className="text-base leading-7 text-foreground">The deposit window closed on 21 September, so the landlord owes the full amount back.</p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span>{model} answered in {runner}</span>
        <time>{at}</time>
        <ContextMeter reading={reading} defaultOpen={open} />
      </div>
    </div>
  )
}

const normal: ContextWindowReading = {
  runner: 'OpenCode', model: 'GLM 5.3', window: 200_000, used: 38_214, usedExact: true, estimate,
  parts: [
    { kind: 'instructions', tokens: 3_120 },
    { kind: 'tools', tokens: 9_400, label: 'Tools and the runner’s own prompt' },
    { kind: 'files', tokens: 6_850, detail: 'lease.pdf, deposit-letter.md' },
    { kind: 'conversation', tokens: 12_300 },
    { kind: 'tool-output', tokens: 5_380 },
    { kind: 'answer', tokens: 1_164, exact: true },
  ],
  cache: { read: 29_900, write: 2_140, fresh: 5_010, costUsd: 0.0182 },
}

export const NormalAnswer: Story = {
  name: 'A normal answer',
  render: () => <Byline model="GLM 5.3" runner="OpenCode" at="10:42" reading={normal} open />,
}

export const NearFull: Story = {
  name: 'A nearly full window',
  render: () => <Byline model="GPT-5.5" runner="Codex" at="11:08" open reading={{
    runner: 'Codex', model: 'GPT-5.5', window: 272_000, used: 251_600, usedExact: true, estimate,
    parts: [
      { kind: 'instructions', tokens: 3_120 },
      { kind: 'tools', tokens: 11_200, label: 'Tools and the runner’s own prompt' },
      { kind: 'files', tokens: 88_400, detail: '14 files, the largest survey.csv' },
      { kind: 'conversation', tokens: 61_000 },
      { kind: 'tool-output', tokens: 85_300 },
      { kind: 'answer', tokens: 2_580, exact: true },
    ],
    cache: { read: 236_000, write: 0, fresh: 13_020, costUsd: 0.21 },
  }} />,
}

export const Compaction: Story = {
  name: 'After a summary',
  render: () => <Byline model="Claude Fable 5" runner="Claude Code" at="12:30" open reading={{
    runner: 'Claude Code', model: 'Claude Fable 5', window: 200_000, used: 31_400, usedExact: true, estimate,
    parts: [
      { kind: 'instructions', tokens: 3_120 },
      { kind: 'tools', tokens: 14_800, label: 'Tools and the runner’s own prompt' },
      { kind: 'conversation', tokens: 9_900, label: 'Summary of earlier turns' },
      { kind: 'tool-output', tokens: 2_700 },
      { kind: 'answer', tokens: 880, exact: true },
    ],
    compaction: { before: 188_000, after: 27_800 },
    cache: { read: 0, write: 30_520, fresh: 0, costUsd: 0.12 },
  }} />,
}

/** Three answers in a row: OpenCode, then Codex, then OpenCode again. Codex starts cold; OpenCode's return reads its
 *  own cache again because its session and its provider still hold the earlier prompt. */
export const RunnerSwitch: Story = {
  name: 'OpenCode, then Codex, then OpenCode',
  render: () => (
    <div className="grid max-w-2xl gap-6 pb-[26rem]">
      {([
        ['GLM 5.3', 'OpenCode', '10:42', normal],
        ['GPT-5.5', 'Codex', '10:47', {
          runner: 'Codex', model: 'GPT-5.5', window: 272_000, used: 21_700, usedExact: true, estimate,
          parts: [
            { kind: 'instructions', tokens: 3_120 },
            { kind: 'tools', tokens: 7_900, label: 'Tools and the runner’s own prompt' },
            { kind: 'carried', tokens: 8_960, detail: '3 turns OpenCode answered' },
            { kind: 'answer', tokens: 1_720, exact: true },
          ],
          handoff: { from: 'OpenCode', carriedTurns: 3, carriedTokens: 8_960 },
          cache: { read: 0, write: 0, fresh: 19_980, costUsd: 0.031 },
        }],
        ['GLM 5.3', 'OpenCode', '10:51', {
          runner: 'OpenCode', model: 'GLM 5.3', window: 200_000, used: 44_900, usedExact: true, estimate,
          parts: [
            { kind: 'instructions', tokens: 3_120 },
            { kind: 'tools', tokens: 9_400, label: 'Tools and the runner’s own prompt' },
            { kind: 'files', tokens: 6_850, detail: 'lease.pdf, deposit-letter.md' },
            { kind: 'conversation', tokens: 18_844 },
            { kind: 'carried', tokens: 2_210, detail: '1 turn Codex answered' },
            { kind: 'tool-output', tokens: 3_400 },
            { kind: 'answer', tokens: 1_076, exact: true },
          ],
          handoff: { from: 'Codex', carriedTurns: 1, carriedTokens: 2_210, returning: true },
          cache: { read: 37_200, write: 4_600, fresh: 2_024, costUsd: 0.0094 },
        }],
      ] as const).map(([model, runner, at, reading], index) => (
        <div key={at} className="grid gap-1">
          <p className="text-base leading-7 text-foreground">Answer {index + 1}.</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>{model} answered in {runner}</span>
            <time>{at}</time>
            <ContextMeter reading={reading} defaultOpen={index === 1} />
          </div>
        </div>
      ))}
    </div>
  ),
}

export const ReturnToRunner: Story = {
  name: 'Back in OpenCode, its cache still warm',
  render: () => <Byline model="GLM 5.3" runner="OpenCode" at="10:51" open reading={{
    runner: 'OpenCode', model: 'GLM 5.3', window: 200_000, used: 44_900, usedExact: true, estimate,
    parts: [
      { kind: 'instructions', tokens: 3_120 },
      { kind: 'tools', tokens: 9_400, label: 'Tools and the runner’s own prompt' },
      { kind: 'files', tokens: 6_850, detail: 'lease.pdf, deposit-letter.md' },
      { kind: 'conversation', tokens: 18_844 },
      { kind: 'carried', tokens: 2_210, detail: '1 turn Codex answered' },
      { kind: 'tool-output', tokens: 3_400 },
      { kind: 'answer', tokens: 1_076, exact: true },
    ],
    handoff: { from: 'Codex', carriedTurns: 1, carriedTokens: 2_210, returning: true },
    cache: { read: 37_200, write: 4_600, fresh: 2_024, costUsd: 0.0094 },
  }} />,
}

export const NoUsage: Story = {
  name: 'A runner that reports no usage',
  render: () => <Byline model="Kimi K3" runner="Hermes" at="13:02" open reading={{
    runner: 'Hermes', model: 'Kimi K3', window: 256_000, estimate,
    parts: [
      { kind: 'instructions', tokens: 3_120 },
      { kind: 'conversation', tokens: 7_400 },
      { kind: 'tool-output', tokens: 1_900 },
    ],
  }} />,
}
