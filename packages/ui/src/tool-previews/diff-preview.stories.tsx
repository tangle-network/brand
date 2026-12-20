import type { Meta, StoryObj } from "@storybook/react";
import { DiffPreview } from "./diff-preview";
import type { ToolPart } from "../types/parts";

const meta = {
  title: "Files/Diff preview",
  component: DiffPreview,
  parameters: { layout: "padded" },
  decorators: [(Story) => <div style={{ maxWidth: 820 }}><Story /></div>],
} satisfies Meta<typeof DiffPreview>;
export default meta;
type Story = StoryObj<typeof meta>;

const before = [
  'import { readMeter } from "./meter";', '',
  'export function sample(room: string) {',
  '  const watts = readMeter(room);',
  '  return { room, watts, unit: "kW" };', '}',
].join('\n') + '\n';
const after = before.replace('unit: "kW"', 'unit: "W"');
const part: ToolPart = { type: "tool", id: "meter-edit", tool: "edit",
  state: { status: "completed", input: { path: "src/sample.ts", before, after } } };

export const ChangedWords: Story = { args: { part } };
export const Split: Story = { args: { part, initialLayout: "split" } };
export const Patch: Story = { args: { part: { ...part, state: { status: "completed", output: {
  patch: "--- a/config.txt\n+++ b/config.txt\n@@ -1 +1 @@\n-delay=10\n+delay=20\n",
} } } } };
export const EmptyFile: Story = { args: { part: { ...part, state: { status: "completed", input: { path: "notes.txt", before: "Draft\n", after: "" } } } } };
export const Waiting: Story = { args: { part: { ...part, state: { status: "running" } } } };
export const Missing: Story = { args: { part: { ...part, state: { status: "completed" } } } };
export const Failed: Story = { args: { part: { ...part, state: { status: "error", error: "The file could not be read." } } } };
export const ExpandContext: Story = { args: { part: { ...part, state: { status: "completed", input: {
  path: "rooms.txt", before: Array.from({ length: 60 }, (_, i) => `Room ${i + 1}\n`).join(""),
  after: Array.from({ length: 60 }, (_, i) => i === 30 ? "Workshop\n" : `Room ${i + 1}\n`).join(""),
} } } } };
export const Fragment: Story = { args: { part: { ...part, state: { status: "completed", input: {
  path: "src/sample.ts", patch: '-unit: "kW"\n+unit: "W"',
} } } } };
