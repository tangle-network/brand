import { useState, type ReactNode } from "react";

const DAY = 86_400_000;
const t0 = Date.parse("2026-08-24T07:00:00.000Z");
const date = (at: number) => new Date(at).toISOString().slice(0, 10);
const action = "rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground disabled:opacity-50";

const sample = (values: (number | null)[]) =>
  values.map((value, index) => ({ at: t0 + DAY * index, value }));

export function HistoryExample({ render, initiallyFrozen = false }: {
  render: (points: ReturnType<typeof sample>) => ReactNode;
  initiallyFrozen?: boolean;
}) {
  const [values, setValues] = useState<(number | null)[]>([2, 0, null, 4]);
  const [frozen, setFrozen] = useState(initiallyFrozen);
  const [selectedTime, select] = useState<number | null>(null);
  const points = sample(values);
  const selected = points.find(point => point.at === selectedTime);
  return (
    <figure className="space-y-4 rounded-xl bg-card p-4 text-card-foreground">
      <figcaption className="font-semibold">Queue delay (ms)</figcaption>
      {render(points)}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action} aria-pressed={frozen} onClick={() => setFrozen(!frozen)}>Freeze history</button>
        <button type="button" className={action} disabled={frozen} onClick={() => setValues([...values, 6])}>Append reading</button>
      </div>
      <details>
        <summary className="cursor-pointer text-sm">View readings</summary>
        <table className="mt-2 w-full text-left text-sm tabular-nums" aria-label="Queue delay readings">
          <thead><tr><th>Date (UTC)</th><th>Delay (ms)</th></tr></thead>
          <tbody>{points.map(point => (
            <tr key={point.at}>
              <td><button type="button" aria-pressed={selectedTime === point.at}
                className="rounded px-1 py-1 text-left"
                onFocus={() => select(point.at)} onPointerEnter={() => select(point.at)}
                onClick={() => select(point.at)}>{date(point.at)}</button></td>
              <td>{point.value ?? "Unavailable"}</td>
            </tr>
          ))}</tbody>
        </table>
        {selected && <output className="block pt-2 text-sm">{date(selected.at)} UTC · {selected.value === null ? "Unavailable" : `${selected.value} ms`}</output>}
      </details>
    </figure>
  );
}

type HistoryStatus = "loading" | "error" | "ready";

export function HistoryRequest({ initial, render }: {
  initial: HistoryStatus;
  render: () => ReactNode;
}) {
  const [status, setStatus] = useState(initial);
  if (status === "ready") return <>{render()}</>;
  return (
    <section className="space-y-3 rounded-xl bg-card p-4 text-card-foreground" aria-label="Queue delay">
      <h3 className="font-semibold">Queue delay</h3>
      {status === "loading" ? <p role="status">Loading readings…</p> : <>
        <p role="alert">Readings could not be loaded.</p>
        <button type="button" className={action} onClick={() => setStatus("ready")}>Retry</button>
      </>}
    </section>
  );
}
