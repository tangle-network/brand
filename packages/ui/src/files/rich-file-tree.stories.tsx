import type { Meta, StoryObj } from "@storybook/react";
import { RichFileTree, type RichFileTreeGitEntry } from "./rich-file-tree";
import type { FileNode } from "./file-tree";

const meta: Meta<typeof RichFileTree> = {
  title: "Files/RichFileTree",
  component: RichFileTree,
  parameters: { layout: "padded", backgrounds: { default: "dark" } },
  decorators: [
    (Story) => (
      <div className="w-full max-w-[440px] h-[630px]">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof RichFileTree>;

const sampleRoot: FileNode = {
  name: "vault",
  path: "",
  type: "directory",
  children: [
    {
      name: "personas",
      path: "personas",
      type: "directory",
      children: [
        { name: "domain-saas-founder.md", path: "personas/domain-saas-founder.md", type: "file" },
        { name: "regression-paranoid-shipper.md", path: "personas/regression-paranoid-shipper.md", type: "file" },
        { name: "skeptical-agent-builder.md", path: "personas/skeptical-agent-builder.md", type: "file" },
      ],
    },
    {
      name: "signals",
      path: "signals",
      type: "directory",
      children: [
        {
          name: "2026-04-28",
          path: "signals/2026-04-28",
          type: "directory",
          children: [
            { name: "router-pricing.md", path: "signals/2026-04-28/router-pricing.md", type: "file" },
            { name: "competitor-launch.md", path: "signals/2026-04-28/competitor-launch.md", type: "file" },
          ],
        },
      ],
    },
    { name: "brief.md", path: "brief.md", type: "file" },
    { name: "README.md", path: "README.md", type: "file" },
  ],
};

const flatPaths = [
  "README.md",
  "brief.md",
  "personas/domain-saas-founder.md",
  "personas/regression-paranoid-shipper.md",
  "personas/skeptical-agent-builder.md",
  "signals/2026-04-28/router-pricing.md",
  "signals/2026-04-28/competitor-launch.md",
]

export const Default: Story = {
  name: "Default (paths input)",
  args: { paths: flatPaths, search: true, selectedPath: "brief.md" },
};

export const FromTreeNode: Story = {
  name: "From recursive FileNode",
  args: { root: sampleRoot, search: true },
};

export const WithGitStatus: Story = {
  name: "With git-status overlays",
  args: {
    paths: [...flatPaths, "src/sample.ts", "src/meter.json"],
    selectedPath: "personas/domain-saas-founder.md",
    workingPath: "src/sample.ts",
    gitStatus: [
      { path: "src/sample.ts", status: "modified" },
      { path: "signals/2026-04-28/router-pricing.md", status: "added" },
      { path: "personas/skeptical-agent-builder.md", status: "modified" },
    ] as RichFileTreeGitEntry[],
    search: true,
  },
};

export const NoSearch: Story = {
  name: "Without search input",
  args: { paths: flatPaths, search: false },
};

export const HugeTree: Story = {
  name: "Huge (5000 files — virtualization smoke test)",
  args: {
    paths: Array.from({ length: 5000 }, (_, i) => {
      const dir = `dir-${Math.floor(i / 50)}`;
      return `${dir}/file-${i}.md`;
    }),
    search: true,
  },
};

// Ink lifts the index during long reading sessions. Desk brings it forward beside
// an editor. Lamp gives a warmer field to an index tracking active work.
export const Ink: Story = { args: { ...WithGitStatus.args, appearance: "ink" } };
export const Desk: Story = { args: { ...WithGitStatus.args, appearance: "desk" } };
export const Lamp: Story = { args: { ...WithGitStatus.args, appearance: "lamp" } };
