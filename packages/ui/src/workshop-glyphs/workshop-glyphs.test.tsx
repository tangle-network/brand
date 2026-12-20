import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { resolveFilePreviewKind } from "../files/file-format";
import {
  CableKnotGlyph, ComputerGlyph, GaugeGlyph, GearTrainGlyph, LampGlyph, LoomGlyph,
  MachineRackGlyph, PaperTicketGlyph, PlugGlyph, PressGlyph, ValveGlyph, glyphForKind,
} from "./index";

describe("workshop glyphs", () => {
  it.each([
    ["document", PaperTicketGlyph], ["code", ComputerGlyph], ["data", GaugeGlyph],
    ["picture", PressGlyph], ["sound", PlugGlyph], ["film", GearTrainGlyph],
    ["research run", LampGlyph], ["play", LoomGlyph], ["agent", MachineRackGlyph], ["tool", ValveGlyph],
  ] as const)("finds the drawing for %s", (kind, Glyph) => {
    expect(glyphForKind(kind)).toBe(Glyph);
  });

  it("uses the same spreadsheet and fallback kinds as the file preview", () => {
    expect(glyphForKind(resolveFilePreviewKind("readings.xlsx"))).toBe(GaugeGlyph);
    expect(glyphForKind(resolveFilePreviewKind("shift.bin"))).toBe(CableKnotGlyph);
  });

  it("ships a still decorative drawing in server-rendered cards", () => {
    const markup = renderToStaticMarkup(<LampGlyph animated size={24} />);
    expect(markup).toContain('width="24" height="24" viewBox="0 0 48 48"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).not.toContain("<animate");
  });

  it("names a standalone drawing", () => {
    const markup = renderToStaticMarkup(<ComputerGlyph label="Code" />);
    expect(markup).toContain('role="img"');
    expect(markup).toContain('aria-label="Code"');
    expect(markup).not.toContain("aria-hidden");
  });
});
