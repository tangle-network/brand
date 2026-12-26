import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { type DataTableQuery, ServerDataTable, type ServerDataTableProps } from "./server-data-table";

interface Charge { id: string; what: string; usd: number }
const rows: Charge[] = [{ id: "a", what: "Compute", usd: 2 }, { id: "b", what: "Top-up", usd: 25 }];

function setup(initial: Partial<DataTableQuery> = {}, props: Partial<ServerDataTableProps<Charge>> = {}) {
  const asked = vi.fn<(query: DataTableQuery) => void>();
  function Host() {
    const [query, setQuery] = useState<DataTableQuery>({ page: 1, pageSize: 25, filters: {}, ...initial });
    return (
      <ServerDataTable
        label="Charges" rows={rows} rowKey={(row) => row.id} total={60} query={query}
        onQueryChange={(next) => { asked(next); setQuery(next); }}
        columns={[
          { key: "what", header: "What", cell: (row) => row.what, filter: { type: "text" } },
          { key: "usd", header: "Amount", sortable: true, cell: (row) => row.usd },
        ]}
        {...props}
      />
    );
  }
  render(<Host />);
  return { asked, user: userEvent.setup() };
}

describe("ServerDataTable", () => {
  it("asks for the next page and stops at the last", async () => {
    const { asked, user } = setup({ page: 2 });
    expect(screen.getByText("26–50 of 60")).toBeInTheDocument();
    const next = screen.getByRole("button", { name: "Next →" });
    await user.click(next);
    await user.click(next);
    expect(asked).toHaveBeenCalledTimes(1);
    expect(asked).toHaveBeenLastCalledWith({ page: 3, pageSize: 25, filters: {} });
    expect(screen.getByText("51–60 of 60")).toBeInTheDocument();
  });

  it("turns full pages without a total, and leads back from an empty one", async () => {
    const { asked, user } = setup({ pageSize: 2 }, { total: null });
    expect(screen.getByText("1–2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next →" }));
    expect(screen.getByText("3–4")).toBeInTheDocument();
    cleanup();

    const end = setup({ page: 3, pageSize: 2 }, { total: null, rows: [] });
    expect(screen.getByText("No more results")).toBeInTheDocument();
    await end.user.click(screen.getByRole("button", { name: "Next →" }));
    expect(end.asked).not.toHaveBeenCalled();
    await end.user.click(screen.getByRole("button", { name: "← Prev" }));
    expect(end.asked).toHaveBeenLastCalledWith({ page: 2, pageSize: 2, filters: {} });
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("sorts descending, ascending, then not at all, from the first page, and keeps the rows in the server's order", async () => {
    const { asked, user } = setup({ page: 3 });
    const sort = screen.getByRole("button", { name: "Sort by Amount" });
    for (const direction of ["desc", "asc", undefined]) {
      await user.click(sort);
      expect(asked).toHaveBeenLastCalledWith({ page: 1, pageSize: 25, filters: {}, sort: direction && { key: "usd", direction } });
    }
    expect(screen.getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[0]!.textContent)).toEqual(["Compute", "Top-up"]);
  });

  it("asks for a search once it is entered, and Clear empties the field", async () => {
    const { asked, user } = setup({ page: 2 });
    const search = screen.getByRole("textbox", { name: "Filter by What" });
    await user.type(search, "gpu");
    expect(asked).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(asked).toHaveBeenLastCalledWith({ page: 1, pageSize: 25, filters: { what: "gpu" } });
    await user.click(screen.getByRole("button", { name: "Clear 1 filter" }));
    expect(asked).toHaveBeenLastCalledWith({ page: 1, pageSize: 25, filters: {} });
    expect(search).toHaveValue("");
  });

  it("says a failed read failed, even with a filter set", () => {
    setup({ filters: { what: "gpu" } }, { rows: [], total: 0, error: "Failed to load" });
    expect(screen.getByText("Failed to load")).toBeInTheDocument();
    expect(screen.queryByText("No results match these filters.")).toBeNull();
  });

  it("opens only the rows that have more to show", async () => {
    const { user } = setup({}, { expand: { label: (row) => `Open ${row.what}`, can: (row) => row.id === "a", render: () => "3 intervals" } });
    expect(screen.queryByRole("button", { name: "Open Top-up" })).toBeNull();
    const toggle = screen.getByRole("button", { name: "Open Compute" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toHaveTextContent("3 intervals");
    await user.click(toggle);
    expect(screen.queryByText("3 intervals")).toBeNull();
  });
});
