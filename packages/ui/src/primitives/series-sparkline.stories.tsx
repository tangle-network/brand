import { HistoryExample, HistoryRequest } from "../../fixtures/charts/chart-history";
import { expect } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react";
import { SeriesSparkline } from "./series-sparkline";

const meta = {
  title: "Primitives/SeriesSparkline",
  component: SeriesSparkline,
  decorators: [(Story, context) => {
    const standalone = !["Live History", "Frozen", "Loading", "Load Error", "Retry", "Long Label"].includes(context.name);
    return <div className="max-w-sm text-foreground">{standalone ?
      <figure className="rounded-xl bg-card p-4 text-card-foreground">
        <figcaption className="mb-3 text-sm font-semibold">{context.args.label}</figcaption>
        <Story />
      </figure> : <Story />}</div>;
  }],
  parameters: { layout: "padded" },
} satisfies Meta<typeof SeriesSparkline>;
export default meta;
type Story = StoryObj<typeof meta>;

const DAY = 86_400_000;
const t0 = Date.parse("2026-09-22T07:00:00.000Z");
const readings = [63, 61, 64, 60, 62, 65, 61, 63, 59, 62, 60, 61];

export const Default: Story = {
  args: {
    label: "Resting heart rate, last twelve readings",
    points: readings.map((value, index) => ({ at: t0 + index * DAY, value })),
  },
  render: (args) => (
    <div className="w-40">
      <SeriesSparkline {...args} />
    </div>
  ),
};

export const SingleReading: Story = {
  args: {
    label: "Weight, single reading",
    points: [{ at: t0, value: 71.4 }],
  },
  render: (args) => (
    <div className="w-40">
      <SeriesSparkline {...args} />
    </div>
  ),
};

const sample = (values: (number | null)[]) =>
  values.map((value, index) => ({ at: t0 + DAY * index, value }));

export const Empty: Story = {
  args: { label: "Queue delay (ms)", points: sample([]) },
};

export const AllUnavailable: Story = {
  args: { label: "Queue delay (ms)", points: sample([null, null]) },
};

export const Zero: Story = {
  args: { label: "Queue delay (ms)", points: sample([0, 0, 0]) },
};

export const Constant: Story = {
  args: { label: "Queue delay (ms)", points: sample([4, 4, 4]) },
};

export const Signed: Story = {
  args: { label: "Queue delay (ms)", points: sample([-3, 0, 7, -1]) },
};

export const Outlier: Story = {
  args: { label: "Queue delay (ms)", points: sample([1, 3, 2, 94, 1]) },
};

export const Dense: Story = {
  args: { label: "Queue delay (ms)", points: sample(Array.from({ length: 720 }, (_, i) => 12 + Math.sin(i / 12) * 5)) },
};

export const Missing: Story = {
  args: { label: "Queue delay (ms)", points: sample([-2, 0, null, 3, 8]) },
};

export const Sparse: Story = {
  args: { label: "Queue delay (ms)", points: sample([2, 5, 1]).map((point, i) => ({ ...point, at: t0 + [0, 2, 19][i]! * DAY })) },
};

export const LiveHistory: Story = {
  args: { label: "Queue delay (ms)", points: [] },
  render: () => <HistoryExample render={points => <SeriesSparkline label="Queue delay (ms)" points={points} />} />,
  play: async ({ canvas, userEvent }) => {
    const append = canvas.getByRole("button", { name: "Append reading" });
    const freeze = canvas.getByRole("button", { name: "Freeze history" });
    await userEvent.click(freeze);
    await expect(append).toBeDisabled();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(append);
    await userEvent.click(canvas.getByText("View readings"));
    await expect(canvas.getByRole("cell", { name: "6" })).toBeVisible();
    await expect(canvas.getByRole("cell", { name: "Unavailable" })).toBeVisible();
  },
};

export const Loading: Story = {
  args: { label: "Queue delay (ms)", points: sample([2, 0, null, 4]) },
  render: args => <HistoryRequest initial="loading" render={() => <SeriesSparkline {...args} />} />,
};

export const LoadError: Story = {
  args: { label: "Queue delay (ms)", points: sample([2, 0, null, 4]) },
  render: args => <HistoryRequest initial="error" render={() => <SeriesSparkline {...args} />} />,
};

export const Retry: Story = {
  ...LoadError,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Retry" }));
    await expect(canvas.getByRole("img", { name: "Queue delay (ms)" })).toBeVisible();
  },
};

export const LongLabel: Story = {
  args: { label: "Queue delay for the asynchronous batch processing workers in the regional reporting service (milliseconds)", points: sample([2, 0, 3]) },
  render: args => <figure><figcaption className="mb-2 text-sm">{args.label}</figcaption><SeriesSparkline {...args} /></figure>,
};

export const Frozen: Story = {
  args: { label: "Queue delay (ms)", points: [] },
  render: () => <HistoryExample initiallyFrozen render={points => <SeriesSparkline label="Queue delay (ms)" points={points} />} />,
};
