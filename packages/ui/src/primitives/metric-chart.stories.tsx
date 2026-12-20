import { useState } from "react";
import { HistoryExample, HistoryRequest } from "../../fixtures/charts/chart-history";
import { expect } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react";
import { MetricChart } from "./metric-chart";

const meta = {
  title: "Primitives/MetricChart",
  component: MetricChart,
  decorators: [(Story, context) => {
    const standalone = !["Live History", "Frozen", "Loading", "Load Error", "Retry", "Long Label", "Legend Filter"].includes(context.name);
    return <div className="max-w-3xl text-foreground">{standalone ?
      <figure className="rounded-xl bg-card p-4 text-card-foreground">
        <figcaption className="mb-3 text-sm font-semibold">{context.args.title}</figcaption>
        <Story />
      </figure> : <Story />}</div>;
  }],
  parameters: { layout: "padded" },
} satisfies Meta<typeof MetricChart>;
export default meta;
type Story = StoryObj<typeof meta>;

const DAY = 86_400_000;
const t0 = Date.parse("2026-08-24T07:00:00.000Z");

const bloodPressure = Array.from({ length: 12 }, (_, index) => ({
  at: t0 + index * 5 * DAY,
  value: 118 + ((index * 7) % 9),
  value2: 74 + ((index * 5) % 8),
}));

const steps = Array.from({ length: 12 }, (_, index) => ({
  at: t0 + index * 5 * DAY,
  value: 6_200 + ((index * 1_937) % 4_800),
}));

export const DualSeries: Story = {
  args: {
    title: "Blood pressure",
    unit: "mmHg",
    decimals: 0,
    points: bloodPressure,
    referenceLines: [
      { value: 120, label: "120 systolic" },
      { value: 80, label: "80 diastolic", series: "secondary" },
    ],
  },
};

export const SingleSeries: Story = {
  args: {
    title: "Steps",
    unit: "steps",
    decimals: 0,
    points: steps,
  },
};

export const SingleReading: Story = {
  args: {
    title: "Weight",
    unit: "kg",
    decimals: 1,
    points: [{ at: t0, value: 71.4 }],
  },
};

const sample = (values: (number | null)[]) =>
  values.map((value, index) => ({ at: t0 + DAY * index, value }));

export const Empty: Story = {
  args: { title: "Queue delay (ms)", points: sample([]) },
};

export const AllUnavailable: Story = {
  args: { title: "Queue delay (ms)", points: sample([null, null]) },
};

export const Zero: Story = {
  args: { title: "Queue delay (ms)", points: sample([0, 0, 0]) },
};

export const Constant: Story = {
  args: { title: "Queue delay (ms)", points: sample([4, 4, 4]) },
};

export const Signed: Story = {
  args: { title: "Queue delay (ms)", points: sample([-3, 0, 7, -1]) },
};

export const Outlier: Story = {
  args: { title: "Queue delay (ms)", points: sample([1, 3, 2, 94, 1]) },
};

export const Dense: Story = {
  args: { title: "Queue delay (ms)", points: sample(Array.from({ length: 720 }, (_, i) => 12 + Math.sin(i / 12) * 5)) },
};

export const Missing: Story = {
  args: { title: "Queue delay (ms)", points: sample([-2, 0, null, 3, 8]) },
};

export const Sparse: Story = {
  args: { title: "Queue delay (ms)", points: sample([2, 5, 1]).map((point, i) => ({ ...point, at: t0 + [0, 2, 19][i]! * DAY })) },
};

export const LiveHistory: Story = {
  args: { title: "Queue delay (ms)", points: [] },
  render: () => <HistoryExample render={points => <MetricChart title="Queue delay (ms)" points={points} />} />,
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
  args: { title: "Queue delay (ms)", points: sample([2, 0, null, 4]) },
  render: args => <HistoryRequest initial="loading" render={() => <MetricChart {...args} />} />,
};

export const LoadError: Story = {
  args: { title: "Queue delay (ms)", points: sample([2, 0, null, 4]) },
  render: args => <HistoryRequest initial="error" render={() => <MetricChart {...args} />} />,
};

export const Retry: Story = {
  ...LoadError,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Retry" }));
    await expect(canvas.getByRole("img", { name: "Queue delay (ms)" })).toBeVisible();
  },
};

export const LongLabel: Story = {
  args: { title: "Queue delay for the asynchronous batch processing workers in the regional reporting service (milliseconds)", points: sample([2, 0, 3]) },
  render: args => <figure><figcaption className="mb-2 text-sm">{args.title}</figcaption><MetricChart {...args} /></figure>,
};

export const Frozen: Story = {
  args: { title: "Queue delay (ms)", points: [] },
  render: () => <HistoryExample initiallyFrozen render={points => <MetricChart title="Queue delay (ms)" points={points} />} />,
};

export const DualUnits: Story = {
  args: { title: "Runtime measurements", points: [] },
  render: () => <div className="space-y-3">
    {[{ name: "Queue delay", unit: "ms", values: [2, 0, null, 6] },
      { name: "Memory used", unit: "MiB", values: [120, 110, 125, 140] }].map(({ name, unit, values }) => (
        <figure key={unit}>
          <figcaption className="text-sm">{name} ({unit})</figcaption>
          <MetricChart title={name} unit={unit} points={sample(values)} />
        </figure>
      ))}
  </div>,
};

function FilteredMetric() {
  const [comparison, setComparison] = useState(true);
  return <figure className="space-y-3 rounded-xl bg-card p-4 text-card-foreground">
    <figcaption className="font-semibold">Queue delay (ms)</figcaption>
    <button type="button" className="rounded-md bg-secondary px-3 py-2 text-sm"
      aria-pressed={comparison} onClick={() => setComparison(!comparison)}>Previous window</button>
    <MetricChart title="Queue delay" unit="ms" points={bloodPressure.map(({ at, value, value2 }) =>
      ({ at, value, value2: comparison ? value2 : undefined }))} />
  </figure>;
}

export const LegendFilter: Story = {
  args: { title: "Queue delay", points: [] },
  render: () => <FilteredMetric />,
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Previous window" });
    const plot = canvas.getByRole("img", { name: "Queue delay" });
    await userEvent.click(toggle);
    await expect(plot.querySelector("path[stroke-dasharray]")).toBeNull();
    await userEvent.keyboard("{Enter}");
    await expect(plot.querySelector("path[stroke-dasharray]")).toBeInTheDocument();
  },
};
