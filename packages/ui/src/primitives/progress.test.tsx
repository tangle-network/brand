import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Progress } from "./progress";

describe("Progress", () => {
  it("announces its reading and reads complete at its maximum", () => {
    render(
      <>
        <Progress value={10} aria-label="Seats used" />
        <Progress value={100} tone="danger" aria-label="Projects used" />
      </>,
    );
    const seats = screen.getByRole("progressbar", { name: "Seats used" });
    expect(seats).toHaveAttribute("aria-valuenow", "10");
    expect(seats).toHaveAttribute("aria-valuemax", "100");
    expect(seats).toHaveAttribute("data-state", "loading");
    expect(screen.getByRole("progressbar", { name: "Projects used" })).toHaveAttribute(
      "data-state",
      "complete",
    );
  });

  it("stacks its segments in their tones and reads their sum", () => {
    const { container } = render(
      <Progress
        aria-label="Context used"
        max={200}
        segments={[{ value: 30, tone: "violet", label: "Instructions" }, { value: 0, tone: "teal", label: "Files" }, { value: 20, tone: "pink", label: "Turns" }]}
      />,
    );
    expect(screen.getByRole("progressbar", { name: "Context used" })).toHaveAttribute("aria-valuenow", "50");
    expect([...container.querySelectorAll("[data-segment]")].map(part => [part.getAttribute("data-segment"), part.getAttribute("data-tone")]))
      .toEqual([["Instructions", "violet"], ["Turns", "pink"]]);
  });
});
