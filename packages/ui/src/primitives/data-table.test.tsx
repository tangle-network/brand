import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "./data-table";

interface Charge { id: string; day: string; usd: number }
const rows: Charge[] = [{ id: "a", day: "4 August", usd: 1 }, { id: "b", day: "3 August", usd: 2 }, { id: "c", day: "3 August", usd: 3 }];
const whole: Record<string, { count: number; total: string }> = { "4 August": { count: 12, total: "$40" }, "3 August": { count: 2, total: "$5" } };

describe("DataTable groups", () => {
  it("heads each group with the total it was given and says when only part of the group is shown", () => {
    render(
      <DataTable
        label="Charges" rows={rows} rowKey={(row) => row.id}
        expand={{ label: (row) => `Open ${row.id}`, render: (row) => row.id }}
        group={{ by: (row) => row.day, heading: ({ day }) => ({ title: day, count: whole[day]?.count, cells: { usd: whole[day]?.total } }) }}
        columns={[{ key: "id", header: "Charge", cell: (row) => row.id }, { key: "note", header: "Note", cell: () => "x" }, { key: "usd", header: "Amount", cell: (row) => row.usd }]}
      />,
    );
    const partial = screen.getByRole("rowgroup", { name: "4 August 1 of 12 shown" });
    expect(within(partial).getAllByRole("row")).toHaveLength(2);
    expect(within(partial).getByText("$40")).toHaveAttribute("data-label", "Amount");
    // The toggle, Charge and Note; the total then falls under Amount.
    expect(within(partial).getByRole("rowheader")).toHaveAttribute("colspan", "3");
    expect(within(screen.getByRole("rowgroup", { name: "3 August" })).getAllByRole("row")).toHaveLength(3);
  });
});
