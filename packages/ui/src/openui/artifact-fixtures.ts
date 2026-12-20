import type { OpenUICardNode } from "./openui-artifact-renderer";

const readings = [54, 53, 51, 52, 48, 47, 45, 42];
const times = readings.map((_, index) => Date.UTC(2026, 11, 18, 8, index * 5));

export const research: OpenUICardNode = {
  id: "press-04-report",
  type: "card",
  mark: "clock",
  title: "Press 04 cooled by 12 °C",
  description: "Sample press log · Eight readings over 35 minutes. The roller warmed briefly at 08:15 before cooling again.",
  children: [
    { type: "chart", title: "Roller temperature", unit: "°C", decimals: 0, timeScale: "time",
      points: readings.map((value, i) => ({ at: times[i]!, value })) },
    { type: "sources", items: [
      { title: "Press 04 · sensor log", detail: "18 Dec 2026 · UTC", content: readings.map((v, i) =>
        new Date(times[i]!).toISOString().slice(11, 16) + "   " + v + " °C").join("\n") },
      { title: "Morning shift note", detail: "18 Dec 2026 · 08:40 UTC",
        content: "The cooling fan stayed on during the check. The log covers one roller on one press." },
    ] },
  ],
};

export const questionnaire: OpenUICardNode = {
  id: "press-04-check",
  type: "card", mark: "keyboard", title: "Plan the next press check",
  description: "Sample shift handoff. You can revise each answer.",
  children: [{ type: "form", id: "next-check", action: { id: "return-check", label: "Return answers" },
    fields: [
      { name: "press", label: "Which press needs a check?", initial: "Press 04" },
      { name: "minutes", label: "How many minutes between readings?", kind: "number", min: 1, max: 60, initial: "5" },
      { name: "note", label: "What should the next shift look for?", placeholder: "e.g. A second rise in temperature" },
    ] }],
};

const shift = [
  { id: "08-00", label: "08:00 UTC", value: "54 °C" },
  { id: "08-05", label: "08:05 UTC", value: "53 °C" },
  { id: "08-10", label: "08:10 UTC", value: "51 °C" },
];

export function dashboard(count: number): OpenUICardNode {
  const arrived = shift.slice(0, count);
  return {
    id: "press-04-live", type: "card", mark: "cabinet", title: "Press 04 readings",
    description: "Sample morning shift · Roller temperature",
    children: [
      { id: "latest", type: "stat", label: "Latest reading", value: arrived.at(-1)?.value ?? "—",
        change: arrived.length ? arrived.at(-1)!.label : "Waiting for the first reading" },
      ...(arrived.length ? [{ id: "log", type: "key_value" as const, items: arrived }] : []),
      { id: "stream", type: "text", text: arrived.length === shift.length
        ? "All three readings received." : "Listening for readings…", tone: "muted" },
    ],
  };
}
