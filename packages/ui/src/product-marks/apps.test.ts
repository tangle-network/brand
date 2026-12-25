import { readFileSync } from "node:fs";
import { palettes } from "@tangle-network/brand";
import { contrast, hexOf, rgb } from "@tangle-network/brand/design-sheet";
import { expect, it } from "vitest";
import { appArtwork } from "./apps";
import { appColor } from "./integrations";

const css = readFileSync(new URL("../styles/app-color.css", import.meta.url), "utf8");
const [, lightness, chroma, tint] = css.match(/--app-row: light-dark\(oklch\(from var\(--app-color\) ([\d.]+) min\(c, ([\d.]+)\) h\), color-mix\(in oklab, var\(--app-color\) (\d+)%/)!.map(Number);

type Three = [number, number, number];
const toLinear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const toGamma = (v: number) => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
function oklab(hex: string): Three {
  const [r, g, b] = rgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675778 * s];
}
function hex([L, a, b]: Three) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return hexOf([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(toGamma));
}
const lightRow = (color: string) => {
  const [, a, b] = oklab(color);
  const scale = Math.min(1, chroma / Math.hypot(a, b));
  return hex([lightness, a * scale, b * scale]);
};
const darkRow = (color: string) => {
  const card = oklab(palettes.dark.card);
  return hex(oklab(color).map((v, i) => (v * tint + card[i] * (100 - tint)) / 100) as Three);
};

it("keeps text readable on every app's colour and on its pale row", () => {
  for (const { id, color } of appArtwork) {
    if (!color?.startsWith("#")) continue;
    const { "--app-on-color": text } = appColor(id).style as Record<string, string>;
    expect(contrast(text, color), `${id} on its colour`).toBeGreaterThanOrEqual(4.5);
    for (const ink of ["ink", "inkMuted"] as const) {
      expect(contrast(palettes.light[ink], lightRow(color)), `${id} light row, ${ink}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palettes.dark[ink], darkRow(color)), `${id} dark row, ${ink}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

it("colours an app under each of its names, and leaves the rest neutral", () => {
  for (const id of ["whatsapp", "whatsapp-business", "linq-whatsapp"]) {
    expect(appColor(id).style).toMatchObject({ "--app-color": "#25d366", "--app-on-color": "#000000", "--app-plate": "#ffffff" });
  }
  expect(appColor("github")).toEqual({ "data-app-color": "ink" });
  expect(appColor("zoom")).toEqual({ "data-app-color": "none" });
});
