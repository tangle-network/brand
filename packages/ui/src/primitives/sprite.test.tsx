import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sprite, spriteFor, type WorkKind } from "./sprite";

describe("work pictures", () => {
  it.each([
    ["report.md", "document"], ["ledger.csv", "spreadsheet"], ["run.log", "log"],
    ["main.ts", "code"], ["plot.webp", "image"], ["voice.wav", "audio"],
    ["scan.pdf", "pdf"], ["movie.mp4", "play"], ["manual.docx", "document"], ["blob", "unknown"],
  ] as const)("uses the same object for %s and its kind", (filename, kind: WorkKind) => {
    expect(spriteFor({ filename })).toBe(spriteFor(kind));
  });

  it("uses the supplied file type and keeps an opaque task ID stable", () => {
    expect(spriteFor({ filename: "image.log", mimeType: "image/png" })).toBe(spriteFor("image"));
    const ids = ["alpha", "beta", "gamma", "delta"];
    const choices = ids.map(taskId => spriteFor({ taskId }));
    expect(ids.reverse().map(taskId => spriteFor({ taskId }))).toEqual(choices.reverse());
    expect(new Set(choices).size).toBeGreaterThan(1);
  });

  it("replaces a decorative cell in place and names standalone artwork", () => {
    const { container, rerender, getByRole } = render(<Sprite name="printer" size={40} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    rerender(<Sprite name="clock" size={96} label="Clock" idle />);
    expect(container.querySelectorAll("[data-work-sprite]")).toHaveLength(1);
    expect(getByRole("img", { name: "Clock" })).toHaveStyle({ width: "96px", height: "96px" });
    expect(container.querySelector("[data-work-sprite=clock]")).toHaveAttribute("data-idle");
  });
});
