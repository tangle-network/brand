import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FilePreview } from "./file-preview";

describe("FilePreview", () => {
  it("renders code through the syntax highlighter, not a plain table", () => {
    const { container, getByText } = render(
      <FilePreview filename="server.ts" content={'const x: number = 1;\nexport { x };'} />,
    );

    // react-syntax-highlighter emits a <code> element; the old plain viewer
    // used a <table>. Asserting both pins the artifact viewer to the shared,
    // theme-aware CodeBlock used by chat.
    expect(container.querySelector("code")).not.toBeNull();
    expect(container.querySelector("table")).toBeNull();

    // Header label carries the extension + line count, and a copy button is wired.
    expect(getByText(/ts · 2 lines/i)).toBeInTheDocument();
    expect(container.querySelector('button[title="Copy to clipboard"]')).not.toBeNull();
  });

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

  it("renders plain text in a pre, without the highlighter", () => {
    const { container } = render(
      <FilePreview filename="notes.txt" content={"just words"} />,
    );
    expect(container.querySelector("pre")).not.toBeNull();
    expect(container.querySelector("code")).toBeNull();
  });
});
