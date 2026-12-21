import { describe, expect, it } from "vitest";
import { compileSheet, LOOKS, sheetStyles } from "./design-sheet.mjs";

describe("design sheets", () => {
  it.each(LOOKS)("compiles %s in both modes", (name) => {
    const out = compileSheet({ extends: name });
    for (const mode of ["dark", "light"] as const) {
      expect(out.metrics[mode].body).toBeGreaterThanOrEqual(4.5);
      expect(out.metrics[mode].mark).toBeGreaterThanOrEqual(3);
      expect(Object.keys(out[mode]).length).toBeGreaterThan(100);
    }
  });
  it("includes the inherited code, chart, shell and type roles", () => {
    const out = compileSheet();
    for (const key of [
      "code-surface",
      "chart-focus",
      "font-sans",
      "radius-composer",
      "chat-rail",
      "duration-base",
    ]) {
      expect(out.dark[key]).toBeTruthy();
      expect(out.light[key]).toBeTruthy();
    }
  });
  it("keeps a middle grey brand readable through hover", () => {
    expect(() => compileSheet({ color: { brand: "#707070" } })).not.toThrow();
  });
  it("accepts just a brand colour and gives a light fill readable button ink", () => {
    expect(compileSheet({ color: { brand: "#eeeaff" } }).light["btn-primary-text"]).toBe("#000000");
  });
  it("rejects a failing body pair in the other mode", () => {
    expect(() => compileSheet({ color: { text: ["#eeeeee", "#ffffff"] } })).toThrow(/light text on page.*4.5/);
  });
  it("rejects unreadable marks", () => {
    expect(() => compileSheet({ color: { mark: "#0b0a13" } })).toThrow(/dark mark on page.*3:1/);
  });
  it("keeps dim text readable when a surface moves and rejects an unreadable fixed sample", () => {
    const deeper = { depth: { step: 1.3 } };
    expect(compileSheet(deeper).dark["text-dim"]).not.toBe(compileSheet().dark["text-dim"]);
    expect(compileSheet(deeper).metrics.dark.body).toBeGreaterThanOrEqual(4.5);
    expect(() => compileSheet({ ...deeper, color: { dim: ["#99999f", "#5e5f65"] } })).toThrow(/dark dim text/);
  });
  it("reports all collapsed steps in both modes", () => {
    expect(compileSheet({ depth: { step: 0 } }).warnings).toHaveLength(6);
    expect(compileSheet({ extends: "ink" }).warnings[0]).toMatch(/light page and panel/);
  });
  it("writes the same dimensions for live and static styles with reduced motion", () => {
    const sheet = { motion: { speed: 2 }, shape: { radius: 4 }, space: { density: 1.25 } };
    const compiled = compileSheet(sheet);
    expect(compiled.light["radius-composer"]).toBe("13px");
    expect(compiled.dark.spacing).toBe("5px");
    expect(sheetStyles(compiled)).toContain("--duration-press: 70ms");
    expect(sheetStyles(compiled)).toContain("--duration-press: 0ms");
    expect(compiled).toEqual(compileSheet(sheet));
  });
  it("rejects invalid numbers and CSS fragments", () => {
    expect(() => compileSheet({ shape: { radius: NaN } })).toThrow(/radius/);
    expect(() => compileSheet({ type: { sans: "Arial;}body{" } })).toThrow(/font family/);
  });
});
