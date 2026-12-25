import { expect, it } from "vitest";
import { numericColumns } from "./markdown-table";

const column = (...cells: string[]) => numericColumns(cells.map((cell) => [cell]))[0];

it("knows figures by the units people write, and leaves mixed text alone", () => {
  for (const cells of [["12 min", "40 s"], ["1 h 20 min", "3 days"], ["2 weeks", "1 week"], ["310 MB", "1.4 GB", "96 kB"], ["12,400 tokens", "88 tok/s"], ["~5 min", "<1 ms"], ["£1,250", "(3.2%)"], ["-4", "+1.5x"]])
    expect(column(...cells), cells.join(", ")).toBe(true);
  for (const cells of [["12 min", "when someone asks"], ["12 minor", "3 min"], ["May 3", "May 4"], ["2026-05-03"], ["3 of 4"], ["min"], [""]])
    expect(column(...cells), cells.join(", ")).toBe(false);
});
