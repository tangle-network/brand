import type { Meta, StoryObj } from "@storybook/react";
import { DataTable, DataTableStatus } from "../primitives/data-table";
import { RunStatusIcon, statusMeta } from "./status-meta";
import { TaskList } from "./task-list";

const meta: Meta = { title: "Run/Status", parameters: { layout: "padded" } };
export default meta;
type Story = StoryObj;

const states = [
  { status: "running", meaning: "At work now" },
  { status: "waiting", meaning: "Held up by a time or an event" },
  { status: "needs-you", meaning: "Held up by a person" },
  { status: "done", meaning: "Finished as it should" },
  { status: "failed", meaning: "Ended with an error" },
  { status: "stopped", meaning: "Ended before it finished" },
  { status: "not-started", meaning: "Still to come" },
  { status: "skipped", meaning: "Passed over on purpose" },
  { status: "idle", meaning: "Open, with nothing to do" },
  { status: "unknown", meaning: "Reported a state nobody named" },
];

/** Every state a run or one of its steps can have. */
export const AllStates: Story = {
  render: () => (
    <DataTable
      label="States"
      columns={[
        { key: "state", header: "State", primary: true, nowrap: true, cell: ({ status }) => <DataTableStatus status={status} /> },
        { key: "meaning", header: "Meaning", cell: ({ meaning }) => meaning },
      ]}
      rows={states}
      rowKey={({ status }) => status}
    />
  ),
};

const steps = [
  { title: "Read the brief", status: "completed" },
  { title: "Film the phone", status: "skipped" },
  { title: "Build the page", status: "failed" },
  { title: "Check the links", status: "not_started" },
  { title: "Publish", status: "not_started" },
];

/** A run that failed halfway: one step was passed over, and two were never reached. */
export const StepsOfAFailedRun: Story = {
  render: () => (
    <ol className="grid max-w-sm gap-3 text-sm">
      {steps.map(({ title, status }) => (
        <li key={title} className="flex items-center gap-2">
          <RunStatusIcon status={status} aria-hidden />
          <span className="flex-1 text-foreground">{title}</span>
          <span style={{ color: `var(${statusMeta(status).token})` }}>{statusMeta(status).label}</span>
        </li>
      ))}
    </ol>
  ),
};

/** A checklist names a skipped task as skipped, and leaves it out of the count. */
export const Checklist: Story = {
  render: () => (
    <TaskList
      className="max-w-lg"
      items={[
        { id: "1", title: "Read the brief", status: "completed" },
        { id: "2", title: "Film the phone", status: "skipped" },
        { id: "3", title: "Build the page", status: "in_progress" },
        { id: "4", title: "Publish", status: "pending" },
      ]}
    />
  ),
};
