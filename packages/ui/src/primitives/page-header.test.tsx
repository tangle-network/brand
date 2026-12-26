import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("renders the title as the page's only h1", () => {
    render(<PageHeader title="Workflows" />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Workflows");
  });

  it("puts the id on the heading so a region can point aria-labelledby at it", () => {
    render(<PageHeader titleId="keys-title" title="API keys" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "id",
      "keys-title",
    );
  });

  // The description is prose ABOUT the page, so it must not land in the
  // heading — a paragraph rendered where a heading goes reads as body copy to a
  // sighted reader and as the page's accessible name to a screen reader.
  it("keeps the description out of the heading", () => {
    render(<PageHeader title="Billing" description="Spend and invoices." />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Billing");
    expect(heading).not.toHaveTextContent("Spend and invoices.");
    expect(screen.getByText("Spend and invoices.")).toBeInTheDocument();
  });

  it("maps Sandbox inputs while keeping title, eyebrow and description separate", () => {
    const { container } = render(<PageHeader title="Activity" titleAs="h3" eyebrow="Workspace" description="Recent events" action={<button type="button">Export</button>} />);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Activity");
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByText("Workspace").tagName).toBe("P");
    expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
    for (const attribute of ["action", "actions", "titleAs", "eyebrow", "level"]) {
      expect(container.querySelector("header")).not.toHaveAttribute(attribute);
    }
  });

  it("gives actions precedence without duplicating controls, including explicit null", () => {
    const fallback = <button type="button">Legacy</button>;
    const { rerender } = render(<PageHeader title="Activity" action={fallback} actions={<button type="button">Canonical</button>} />);
    expect(screen.getByRole("button", { name: "Canonical" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Legacy" })).toBeNull();
    rerender(<PageHeader title="Activity" action={fallback} actions={null} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
