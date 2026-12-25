import { palettes } from "@tangle-network/brand";
import { contrast } from "@tangle-network/brand/design-sheet";
import { expect, it } from "vitest";
import { appArtwork } from "./apps";
import { integrationArtwork } from "./integrations";

it("keeps every app colour readable against the real page and card, and its text readable on it", () => {
  for (const { id, colors = {} } of appArtwork) for (const theme of ["light", "dark"] as const) {
    const color = colors[theme];
    if (!color) continue;
    for (const plane of [palettes[theme].canvas, palettes[theme].card]) {
      expect(contrast(color.fill, plane), `${id} ${theme} on ${plane}`).toBeGreaterThanOrEqual(3);
    }
    expect(contrast(color.onFill, color.fill), `${id} ${theme} text`).toBeGreaterThanOrEqual(4.5);
  }
});

it("gives WhatsApp its colours under each of its names", () => {
  for (const id of ["whatsapp", "whatsapp-business", "linq-whatsapp"]) {
    expect(integrationArtwork(id).mark?.colors).toEqual({
      light: { fill: "#111b21", onFill: "#ffffff" }, dark: { fill: "#25d366", onFill: "#000000" },
    });
  }
});
