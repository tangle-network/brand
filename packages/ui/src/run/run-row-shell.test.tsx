import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatDuration } from "../utils/format";
import { RunRowShell } from "./run-row-shell";

function renderShell(
  status: "running" | "success" | "error" | "idle",
  extra: { durationMs?: number; collapsedError?: string } = {},
) {
  return render(
    <RunRowShell
      icon={<span data-testid="lead-icon">icon</span>}
      title="Ran command"
      status={status}
      {...extra}
    >
      <div>body</div>
    </RunRowShell>,
  );
}

describe("RunRowShell", () => {
  it("keeps the semantic lead icon visible in every status (no hijack)", () => {
    for (const status of ["running", "success", "error", "idle"] as const) {
      const { unmount } = renderShell(status);
      expect(screen.getByTestId("lead-icon")).toBeInTheDocument();
      expect(screen.getByText("Ran command")).toBeInTheDocument();
      unmount();
    }
  });

  it("marks the running row for its orbit without replacing the tool icon", () => {
    const { container } = renderShell("running");
    expect(container.querySelector("[data-run-row]")).toHaveAttribute("data-running", "true");
    expect(screen.getByTestId("lead-icon")).toBeVisible();
    expect(container.querySelector("[data-run-row-status]")).toBeNull();
  });

  it("renders no status dot on success (success is silence)", () => {
    const { container } = renderShell("success", { durationMs: 1200 });
    expect(container.querySelector("[data-run-row-status]")).toBeNull();
  });

  it("marks a failure on the row's own glyph, with the collapsed error under it", () => {
    const { container } = renderShell("error", {
      collapsedError: "exit code 1",
    });
    expect(
      container.querySelector('[data-run-row-status="error"]'),
    ).not.toBeNull();
    expect(screen.getByText("exit code 1")).toBeInTheDocument();
  });

  it("keeps the same raised surface when its details open", () => {
    const { container, rerender } = render(<RunRowShell icon="i" title="Read" open={false}>Output</RunRowShell>);
    const row = container.querySelector("[data-run-row]");
    expect(row).toHaveClass("tangle-run-row");
    expect(row).toHaveAttribute("data-state", "closed");
    rerender(<RunRowShell icon="i" title="Read" open>Output</RunRowShell>);
    expect(row).toHaveAttribute("data-state", "open");
    expect(row).toContainElement(screen.getByText("Output"));
  });

  it("reveals the completed duration on hover only", () => {
    const { container } = renderShell("success", { durationMs: 1840 });
    const duration = container.querySelector("[data-run-row-duration]");
    expect(duration).not.toBeNull();
    expect(duration!.textContent).toBe(formatDuration(1840));
    expect(duration!.className).toContain("opacity-0");
    expect(duration!.className).toContain("group-hover:opacity-100");
  });

  it("shows no duration while running", () => {
    const { container } = renderShell("running", { durationMs: 1840 });
    expect(container.querySelector("[data-run-row-duration]")).toBeNull();
  });

  it("keeps the disclosure chevron separate from the tool icon", () => {
    const { container } = renderShell("success");
    const chevron = container.querySelector("[data-run-row-chevron]");
    expect(chevron).not.toBeNull();
    expect(chevron?.parentElement).toBe(screen.getByRole("button"));
    expect(chevron).toHaveAttribute("aria-hidden", "true");
  });

  it("is not expandable and has no chevron when no children are provided", () => {
    const { container } = render(
      <RunRowShell icon={<span>i</span>} title="Reasoning" />,
    );
    // The trigger button is disabled when there is no expandable body.
    const button = screen.getByRole("button", { name: /reasoning/i });
    expect(button).toBeDisabled();
    expect(container.querySelector("[data-run-row-chevron]")).toBeNull();
  });
});
