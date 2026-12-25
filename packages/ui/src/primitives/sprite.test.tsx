import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sprite, spriteFor, type WorkKind } from "./sprite";

describe("work icons", () => {
  it.each([
    ["report.md", "document"], ["ledger.csv", "spreadsheet"], ["run.log", "log"],
    ["main.ts", "code"], ["plot.webp", "image"], ["voice.wav", "audio"],
    ["scan.pdf", "pdf"], ["movie.mp4", "play"], ["manual.docx", "document"], ["blob", "unknown"],
  ] as const)("uses the same icon for %s and its kind", (filename, kind: WorkKind) => {
    expect(spriteFor({ filename })).toBe(spriteFor(kind));
  });

  it("uses the supplied file type and marks a task as work, not as a kind of file", () => {
    expect(spriteFor({ filename: "image.log", mimeType: "image/png" })).toBe(spriteFor("image"));
    expect(spriteFor({ taskId: "alpha" })).toBe(spriteFor("run"));
  });

  it("replaces a decorative cell in place and names standalone artwork", () => {
    const { container, rerender, getByRole } = render(<Sprite name="printer" size={40} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    rerender(<Sprite name="clock" size={96} label="Clock" />);
    expect(container.querySelectorAll("[data-work-sprite]")).toHaveLength(1);
    expect(getByRole("img", { name: "Clock" })).toHaveStyle({ width: "96px", height: "96px" });
  });
});
