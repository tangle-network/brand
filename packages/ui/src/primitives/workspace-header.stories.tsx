import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Button } from "./button";
import { WorkspaceHeader } from "./workspace-header";

const options = [
  { value: "chat", label: "Conversation" },
  { value: "work", label: "Workspace" },
  { value: "history", label: "History" },
];

const meta = {
  title: "Primitives/WorkspaceHeader",
  component: WorkspaceHeader,
  parameters: { layout: "fullscreen" },
  args: {
    label: "Session",
    views: { "aria-label": "View", options, value: "work", onValueChange: () => {} },
  },
  render: function Header(args) {
    const [view, select] = useState(args.views.value);
    return <WorkspaceHeader {...args} views={{ ...args.views, value: view, onValueChange: select }} />;
  },
} satisfies Meta<typeof WorkspaceHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Views: Story = {};
export const WithActions: Story = {
  args: {
    leading: <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Projects</Button>,
    status: <span className="hidden truncate text-muted-foreground md:block">All changes saved</span>,
    actions: <Button variant="ghost" size="sm">Share</Button>,
  },
};
