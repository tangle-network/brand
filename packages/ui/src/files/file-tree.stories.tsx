import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { FileTree, type FileNode } from "./file-tree";

export default { title: "Files/FileTree", component: FileTree } satisfies Meta<typeof FileTree>;

const root: FileNode = {
  name: "Launch", path: "/", type: "directory", children: [
    { name: "Evidence", path: "/Evidence", type: "directory", children: [
      { name: "interviews.pdf", path: "/Evidence/interviews.pdf", type: "file" },
      { name: "responses.csv", path: "/Evidence/responses.csv", type: "file" },
    ] },
    { name: "Launch brief.md", path: "/Launch brief.md", type: "file" },
  ],
};

function LaunchFiles() {
  const [selected, select] = useState("/Launch brief.md");
  return <div className="mx-auto max-w-md"><FileTree root={root} selectedPath={selected} onSelect={select} /></div>;
}

export const Launch: StoryObj = { render: () => <LaunchFiles /> };
