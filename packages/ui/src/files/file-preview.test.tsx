import { describe, it, expect } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { FileArtifactPane } from "./file-artifact-pane";
import { FilePreview } from "./file-preview";

describe("FilePreview", () => {
  it("renders code through the syntax highlighter, not a plain table", () => {
    const { container, getByText } = render(
      <FilePreview filename="server.ts" content={'const x: number = 1;\nexport { x };'} />,
    );

    // The shared highlighter emits a <code> element; the old plain viewer
    // used a <table>. Asserting both pins the artifact viewer to the shared,
    // theme-aware CodeBlock used by chat.
    expect(container.querySelector("code")).not.toBeNull();
    expect(container.querySelector("table")).toBeNull();

    const header = container.querySelector("header");
    expect(container.querySelectorAll("header")).toHaveLength(1);
    expect(header).toContainElement(getByText("2 lines"));
    expect(header).toContainElement(getByText("server.ts"));
    expect(header?.querySelector('button[title="Copy to clipboard"]')).toBeTruthy();
    expect(container.querySelectorAll('button[title="Copy to clipboard"]')).toHaveLength(1);
    expect(container.querySelector("pre")).not.toContainElement(header);
  });

  it.each(["recording.wav", "report.pdf", "cover.png", "clip.webm", "parcel.bin", "stock.xlsx"])(
    "keeps the identity and actions for %s in one header when a preview is unavailable", filename => {
      const { container, getByRole, getByText } = render(<FileArtifactPane filename={filename}
        path={`saved/${filename}`} onDownload={() => {}} onClose={() => {}} />);
      const header = container.querySelector("header");
      expect(container.querySelectorAll("header")).toHaveLength(1);
      expect(header).toContainElement(getByText(filename));
      expect(header).toContainElement(getByText(`saved/${filename}`));
      expect(header).toContainElement(getByRole("button", { name: `Download ${filename}` }));
      expect(header).toContainElement(getByRole("button", { name: `Close ${filename}` }));
      expect(getByRole("status")).toBeVisible();
    },
  );

  it("renders JSON through the highlighter too", () => {
    const { container } = render(
      <FilePreview filename="config.json" content={'{\n  "a": 1\n}'} />,
    );
    expect(container.querySelector("code")).not.toBeNull();
    expect(container.querySelector("table")).toBeNull();
  });

  it("routes MIME-detected json on an extensionless file to the code viewer", () => {
    const { container } = render(
      <FilePreview filename="config" mimeType="application/json" content={'{"a":1}'} />,
    );
    expect(container.querySelector("code")).not.toBeNull();
    expect(container.querySelector("pre.bg-background")).toBeNull(); // not the plain TextPreview
  });

  it("keeps headings and exact values in ragged CSV rows without a heading for every cell", () => {
    const { getByRole, getAllByRole } = render(
      <FilePreview filename="Scope.csv" content={'Work,,Notes\n"Door, east",0,"line 1\nline 2",extra\nTrim'} />,
    );
    expect(getByRole("table", { name: "Scope.csv" })).toBeTruthy();
    expect(getAllByRole("columnheader").map((n) => n.textContent)).toEqual(["Work", "Column 2", "Notes", "Column 4"]);
    expect(getByRole("cell", { name: "Door, east" })).toBeTruthy();
    expect(getByRole("cell", { name: "0" })).toBeTruthy();
    expect(getByRole("cell", { name: /^line 1\s+line 2$/ }).textContent).toContain("line 1\nline 2");
    expect(getAllByRole("cell")).toHaveLength(8);
  });

  it("discloses omitted columns and never shows a partial quoted record as a price", () => {
    const headers = Array.from({ length: 43 }, (_, i) => "Item " + (i + 1));
    const { container, getAllByRole } = render(
      <FilePreview filename="Prices.csv" content={headers.join(",") + '\nSaved,710\nIncomplete,"' + "9".repeat(2_000_000)} />,
    );
    expect(getAllByRole("columnheader")).toHaveLength(40);
    expect(container.textContent).toContain("First 40 of 43 columns");
    expect(container.textContent).toContain("Showing first 1 row");
    expect(container.textContent).toContain("Saved");
    expect(container.textContent).not.toContain("Incomplete");
  });

  it("filters saved rows by their visible values while preserving source row numbers", () => {
    const { getByRole, getByText, queryByRole } = render(
      <FilePreview
        filename="Inventory.xlsx"
        worksheets={[{
          name: "Parts", columns: ["Code", "Part", "Stock"], clipped: true,
          rows: [
            { number: 4, cells: ["002", "Clamp", "0"] },
            { number: 8, cells: ["006", "Latch", "4"] },
          ],
        }]}
      />,
    );
    const search = getByRole("searchbox", { name: "Find in sheet" });
    fireEvent.change(search, { target: { value: "CLAMP" } });
    expect(getByRole("table", { name: "Parts" })).toHaveTextContent("002");
    expect(getByRole("cell", { name: "4" })).toBeInTheDocument();
    expect(getByRole("cell", { name: "0" })).toBeInTheDocument();
    expect(queryByRole("cell", { name: "Latch" })).toBeNull();
    expect(getByText(/Partial sheet/)).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "missing" } });
    expect(getByText("No matching rows")).toBeInTheDocument();
    expect(queryByRole("table")).toBeNull();
    fireEvent.change(search, { target: { value: "" } });
    expect(getByRole("cell", { name: "8" })).toBeInTheDocument();
  });

  it("keeps the original download when the host has no worksheet values", () => {
    const { getByText, queryByRole } = render(<FilePreview filename="Ledger.xlsx" worksheets={[]} />);
    expect(getByText(/Download to open this workbook/)).toBeInTheDocument();
    expect(queryByRole("table")).toBeNull();
  });

  it("renders plain text in a pre, without the highlighter", () => {
    const { container } = render(
      <FilePreview filename="notes.txt" content={"just words"} />,
    );
    expect(container.querySelector("pre")).not.toBeNull();
    expect(container.querySelector("code")).toBeNull();
  });
});
