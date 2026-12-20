import type { Meta, StoryObj } from "@storybook/react";
import * as React from "react";
import type { ControlSize } from "../lib/control-presentation";
import { Card } from "./card";
import { Field } from "./field";
import { Input } from "./input";
import { SegmentedControl } from "./segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Slider } from "./slider";
import { Table, TableBody, TableCell, TableCheck, TableHead, TableHeader, TableRow } from "./table";

// Snapshots for offline stories. Products read the current rates from
// https://sandbox.tangle.tools/v1/pricing/sandboxes (pools.general).
const core = { shared: 0.010445613415710504, dedicated: 0.0313 };
const memory = 0.007050789055604591;
const disk = 0.0007344571932921447;
const minimum = 0.04;
const machines = [1, 2, 4, 8];
const count = (n: number) => n.toLocaleString("en-US");
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

interface EstimateProps {
  size: ControlSize;
  fill: boolean;
}

function Estimate({ size, fill }: EstimateProps) {
  const id = React.useId();
  const [agents, setAgents] = React.useState(10);
  const [hours, setHours] = React.useState(4);
  const [days, setDays] = React.useState("30");
  const [machine, setMachine] = React.useState("2");
  const [cores, setCores] = React.useState<keyof typeof core>("shared");
  const rate = Math.max(minimum, Number(machine) * (core[cores] + 2 * memory) + 2 * disk);
  const valid = Number.isInteger(Number(days)) && Number(days) >= 1 && Number(days) <= 31;
  const usage = agents * hours * Number(days);

  return (
    <Card className="grid min-w-0 content-start gap-5 rounded-[var(--radius-panel)] border-0 p-5 sm:p-7">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border pb-5">
        <output aria-label="Monthly compute cost" className="text-4xl font-semibold tracking-tight tabular-nums">
          {valid ? money.format(rate * usage) : "—"}
        </output>
        {valid && <span className="text-sm text-muted-foreground">{count(usage)} machine {usage === 1 ? "hour" : "hours"}</span>}
      </header>
      <Field label="Agents at once" htmlFor={id + "-agents"} value={count(agents)} size={size}>
        <Slider
          scale="log" min={1} max={1000} step={1} marks={[1, 10, 100, 1000]}
          value={[agents]} onValueChange={([value]) => setAgents(value)} formatValue={count}
        />
      </Field>
      <Field label="Hours per day" htmlFor={id + "-hours"} value={hours} size={size}>
        <Slider min={1} max={24} step={1} value={[hours]} onValueChange={([value]) => setHours(value)} />
      </Field>
      <Field
        label="Machine" htmlFor={id + "-machine"} size={size}
        aside={<span className="text-muted-foreground">2 GB disk</span>}
        hint={<><b>${rate.toFixed(4)}</b>/hour, billed by the second.</>}
      >
        <Select value={machine} onValueChange={setMachine}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {machines.map((cpu) => (
              <SelectItem key={cpu} value={String(cpu)}>{cpu} vCPU · {2 * cpu} GB RAM</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <div className="flex flex-wrap items-start gap-4">
        <Field label="Cores" htmlFor={id + "-cores"} size={size} className="grow">
          <SegmentedControl
            fill={fill} value={cores} onValueChange={setCores}
            options={[{ value: "shared", label: "Shared" }, { value: "dedicated", label: "Dedicated" }]}
          />
        </Field>
        <Field label="Days" htmlFor={id + "-days"} size={size} className="w-24" error={valid ? undefined : "Use 1–31."}>
          <Input
            type="number" inputMode="numeric" min={1} max={31} step={1}
            value={days} onChange={(event) => setDays(event.target.value)} placeholder="1 to 31"
          />
        </Field>
      </div>
    </Card>
  );
}

// https://id.tangle.tools/v1/plans and the Sandbox allowAccelerators policy:
// https://github.com/tangle-network/agent-container/blob/e3b58b10637f3c121cc2a805bae54eb41ad26118/products/sandbox/api/src/types.ts#L122-L163
const plans = [
  { name: "Pay as you go", price: "$0", credit: "$0", concurrent: "100", snapshots: 3, transfer: "100 GiB", extra: "Blocked", gpu: false },
  { name: "Pro", price: "$29.99", credit: "$29.99", concurrent: "No plan limit", snapshots: 10, transfer: "2 TB", extra: "$0.05/GB", gpu: true, featured: true },
  { name: "Team", price: "$99", credit: "$99", concurrent: "No plan limit", snapshots: 25, transfer: "2 TB", extra: "$0.04/GB", gpu: true },
];
const rows = [
  ["price", "Monthly fee"],
  ["credit", "Usage credit"],
  ["concurrent", "Sandboxes at once"],
  ["snapshots", "Snapshots per sandbox"],
  ["transfer", "Monthly data out"],
  ["extra", "Extra data out"],
  ["gpu", "GPU access"],
] as const;

function Plans() {
  return (
    <Table variant="comparison" aria-label="Sandbox plans">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Feature</TableHead>
          {plans.map((plan) => (
            <TableHead scope="col" key={plan.name} data-featured={plan.featured}>{plan.name}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(([key, label]) => (
          <TableRow key={key} data-price={key === "price" || undefined}>
            <TableHead scope="row">{label}</TableHead>
            {plans.map((plan) => (
              <TableCell key={plan.name} data-featured={plan.featured}>
                {key === "gpu" ? <TableCheck included={plan.gpu} /> : plan[key]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Pricing(props: EstimateProps) {
  return (
    <main className="mx-auto grid min-h-svh w-full max-w-7xl content-center items-start gap-10 px-4 py-8 sm:px-8 xl:grid-cols-[26rem_1fr]">
      <section className="mx-auto w-full max-w-lg">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Monthly compute</h2>
        <Estimate {...props} />
      </section>
      <section className="min-w-0">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Compare plans</h2>
        <Plans />
      </section>
    </main>
  );
}

const meta = {
  title: "Primitives/Pricing",
  component: Pricing,
  parameters: { layout: "fullscreen" },
  argTypes: { size: { control: "select", options: ["sm", "md", "lg"] } },
  args: { size: "md", fill: false },
} satisfies Meta<typeof Pricing>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = { globals: { theme: "light" } };
export const Dark: Story = { globals: { theme: "dark" } };
export const FullWidth: Story = { args: { size: "lg", fill: true } };
