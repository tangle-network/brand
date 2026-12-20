import { useEffect, useMemo, useState } from "react";
import type { CodeRunEvent } from "./run-events";
import type { Meta, StoryObj } from "@storybook/react"
import "../../styles/marketing.css"
import { CodeRunPanel, ProgramEditor, type CodeRunAgent } from "./index"
// Real runs on production Tangle, 18 Dec 2026. Each program is shown exactly as it ran, beside its own recording, and
// printed the watch link shown under the terminal. Python waits for the released terminal attach in the Python SDK.
import claudeCast from "../../../fixtures/story/code/hero-claude.cast?url"
import failedCast from "../../../fixtures/story/code/failed-opencode.cast?url"
import claudeTs from "../../../fixtures/story/code/hero-claude.ts.txt?raw"
import failedTs from "../../../fixtures/story/code/failed-opencode.ts.txt?raw"
import claudeLogo from "../../product-marks/claude-code.svg?url"
import opencodeLogo from "../../product-marks/opencode.svg?url"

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

const sample = [
  'import { readMeter } from "./meter";', '',
  'export interface Reading {', '  room: string;', '  watts: number;', '  unit: string;', '}', '',
  'export function sample(room: string): Reading {', '  const watts = readMeter(room);', '',
  '  return {', '    room,', '    watts,', '    unit: "kW",', '  };', '}', '',
].join('\n');
const check = [
  'import { strict as assert } from "node:assert";',
  'import { sample } from "../src/sample";', '',
  'const reading = sample("North room");', '',
  'assert.equal(reading.unit, "W");',
  'console.log(reading.room, reading.watts, reading.unit);', '',
].join('\n');

type EditorMessage =
  | { action: "visit"; file: string; line: number }
  | { action: "save"; file: string; first: number; last: number; contents: string; modified: boolean };

function fromEditor(msg: EditorMessage): CodeRunEvent {
  return msg.action === "visit" ? { type: "opened", path: msg.file, lines: [msg.line, msg.line] } :
    { type: "edited", path: msg.file, lines: [msg.first, msg.last], source: msg.contents, gitStatus: msg.modified ? "modified" : undefined };
}

type ShellMessage = ["exec", string, string, number] | ["stdout", string] | ["exit", number];

function fromShell(msg: ShellMessage): CodeRunEvent {
  switch (msg[0]) {
    case "exec": return { type: "ran", command: msg[1], path: msg[2], lines: [msg[3], msg[3]] };
    case "stdout": return { type: "output", text: msg[1] };
    case "exit": return { type: "finished", exitCode: msg[1] };
  }
}

const frames = [
  [fromEditor({ action: "visit", file: "src/sample.ts", line: 9 })],
  [fromEditor({ action: "save", file: "src/sample.ts", first: 12, last: 16, modified: true, contents: sample.replace('"kW"', '"W"') })],
  [fromShell(["exec", "node tests/reading.ts", "tests/reading.ts", 6]), fromShell(["stdout", "North room "])],
  [fromShell(["stdout", "240 W\n"]), fromShell(["exit", 0])],
];
const files = { "src/sample.ts": sample, "src/meter.ts": 'export const readMeter = (room: string) => room === "North room" ? 240 : 0;\n', "tests/reading.ts": check, "README.md": "# Meter readings\n\nReport each room in watts.\n" };

function Replay({ frame = 0, failed = false }: { frame?: number; failed?: boolean }) {
  const [step, setStep] = useState(frame);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (step === frames.length - 1) setPlaying(false);
      else setStep(step + 1);
    }, 1400);
    return () => clearTimeout(timer);
  }, [playing, step]);
  const events = useMemo(() => failed ? [...frames.slice(0, 3).flat(), fromShell(["stdout", "meter offline\n"]), fromShell(["exit", 1])] : frames.slice(0, step + 1).flat(), [step, failed]);
  return <div style={{ maxWidth: 1120 }}>
    <CodeRunPanel run={{ id: "meter-replay", title: "Fix the meter reading", files, events }} />
    {!failed && <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[var(--chat-muted)]">
      <button className="min-h-11 rounded-xl border border-border bg-card px-4 font-medium text-foreground" type="button" onClick={() => {
        if (step === frames.length - 1) setStep(0);
        setPlaying(!playing);
      }}>{playing ? "Pause replay" : "Play sample run"}</button>
      <label className="flex items-center gap-3">Frame {step + 1} of 4<input
        aria-label="Replay frame" type="range" min="0" max="3" value={step} onChange={e => { setPlaying(false); setStep(Number(e.target.value)); }} /></label>
    </div>}
  </div>;
}

export const Opened: Story = { render: () => <Replay /> };
export const Edited: Story = { render: () => <Replay frame={1} /> };
export const RanCommand: Story = { render: () => <Replay frame={2} /> };
export const Finished: Story = { render: () => <Replay frame={3} /> };
export const FailedCommand: Story = { render: () => <Replay failed /> };

export const Paused: Story = {
  render: () => <Replay frame={1} />,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>(".sc-follow")?.click();
  },
};
export const WaitingForFile: Story = { args: { run: { id: "waiting", title: "Check the meter", files: {}, events: [] } } };
export const MissingSource: Story = { args: { run: { id: "partial", title: "Check the meter", files: {}, events: [
  { type: "edited", path: "src/reading.ts", lines: [3, 5] },
] } } };
