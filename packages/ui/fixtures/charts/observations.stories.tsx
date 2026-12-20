import type { StoryObj } from "@storybook/react";
import { expect } from "storybook/test";
import { useState, type ComponentType } from "react";
import { metricBars, timeSeries } from "@tangle-network/charts";
import { Events, FigureView, Meter } from "@tangle-network/charts/react";
import "@tangle-network/charts/figure.css";
import "@tangle-network/charts/react/live.css";

export default {
  title: "Charts/Recorded observations",
  decorators: [(Story: ComponentType) => (
    <div style={{ maxWidth: "48rem", padding: "1rem", borderRadius: "0.75rem", background: "var(--bg-card)", color: "var(--text-primary)" }}>
      <Story />
    </div>
  )],
};

const signed = (width: number) => metricBars([
  { id: "batch", label: "Batch", value: -2 },
  { id: "queue", label: "Queue", value: 0 },
  { id: "worker", label: "Worker", value: 4 },
  { id: "archive", label: "Archive", value: null },
], { measure: "Delay change", unit: "ms", domain: [-4, 6], width });

export const SignedBars = {
  render: () => <FigureView figure={signed} fitContainer presentation="report" />,
};

export const Budget = {
  render: () => <figure><figcaption>Compute budget</figcaption>
    <Meter used={24} total={80} text="Compute budget" format={value => `$${value}`} compact />
  </figure>,
};

export const InsufficientData = {
  render: () => <FigureView figure={metricBars([], { measure: "queue delay", unit: "ms", domain: [0, 10] })} />,
};

const origin = Date.UTC(2026, 8, 1, 12);
const clock = (at: number) => new Date(at).toISOString().slice(11, 19);
const observations = [
  { id: "batch-01", at: origin, value: 0 },
  { id: "batch-02", at: origin + 2_000, value: 2 },
  { id: "batch-03", at: origin + 7_000, value: null },
  { id: "batch-04", at: origin + 43_000, value: 5 },
];

function History() {
  const [rows, setRows] = useState(observations);
  const [selectedId, select] = useState<string | null>(null);
  const measured = rows.filter(row => row.value !== null);
  const selected = rows.find(row => row.id === selectedId);
  const report = (width: number) => timeSeries([{
    id: "delay", label: "Queue delay", points: rows.map(row => ({ x: row.at, y: row.value })),
  }], {
    x: { label: "Time (UTC)", domain: [origin, rows[rows.length - 1]!.at] },
    y: { label: "Delay", unit: "ms", domain: [0, 10] },
    formatX: clock, crosshair: true, selectable: true, width,
  });
  return <section>
    <FigureView figure={report} fitContainer onPointSelect={index => select(measured[index]?.id ?? null)} />
    {selected && <output>{selected.id} · {clock(selected.at)} UTC · {selected.value} ms</output>}
    <button type="button" onClick={() => setRows([...rows, {
      id: `batch-${rows.length + 1}`, at: rows[rows.length - 1]!.at + 8_000, value: 3,
    }])}>Append observation</button>
  </section>;
}
export const IrregularTime = { render: () => <History /> };

const events = Array.from({ length: 180 }, (_, i) => origin + 1_000 * i);
function EventHistory() {
  const [index, setIndex] = useState(0);
  const [opened, open] = useState<number | null>(null);
  return <section>
    <h3>Batch completions</h3>
    <Events at={events} from={origin} to={events[events.length - 1]!} label="Batch completions"
      axis={clock} time={clock} ticks={3}
      cursor={{ index, onChange: setIndex, onOpen: open, describe: i => `Batch ${i + 1}` }} />
    {opened !== null && <output>Batch {opened + 1} · {clock(events[opened]!)} UTC</output>}
  </section>;
}
export const DenseEvents: StoryObj = {
  render: () => <EventHistory />,
  play: async ({ canvas, userEvent }) => {
    const cursor = await canvas.findByRole("slider", { name: "Batch completions" });
    cursor.focus();
    await userEvent.keyboard("{End}{Enter}");
    await expect(canvas.getByRole("status")).toHaveTextContent("Batch 180 · 12:02:59 UTC");
    await userEvent.keyboard("{Home}{Enter}");
    await expect(canvas.getByRole("status")).toHaveTextContent("Batch 1 · 12:00:00 UTC");
  },
};
