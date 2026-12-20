import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, it } from "vitest";
import { creatureFor } from "./identicon";

type Lab = [number, number, number];

// sRGB to CIELAB under the D65 reference white.
function lab(hex: string): Lab {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const f = (v: number) => v > (6 / 29) ** 3 ? Math.cbrt(v) : v / (3 * (6 / 29) ** 2) + 4 / 29;
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.0721750 * b);
  const z = f((0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// CIEDE2000 with unit parametric factors. Reference pairs from Sharma, Wu & Dalal:
// https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/
function deltaE([l1, a1, b1]: Lab, [l2, a2, b2]: Lab) {
  const rad = Math.PI / 180;
  const cos = (degrees: number) => Math.cos(degrees * rad);
  const sin = (degrees: number) => Math.sin(degrees * rad);
  const chromaFactor = (c: number) => Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7));
  const cMean = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const adjust = 1 + (1 - chromaFactor(cMean)) / 2;
  const c1 = Math.hypot(a1 * adjust, b1);
  const c2 = Math.hypot(a2 * adjust, b2);
  const hue = (a: number, b: number) => (Math.atan2(b, a * adjust) / rad + 360) % 360;
  const h1 = hue(a1, b1);
  const h2 = hue(a2, b2);
  const achromatic = c1 * c2 === 0;
  let dh = achromatic ? 0 : h2 - h1;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  let h = achromatic ? h1 + h2 : (h1 + h2) / 2;
  if (!achromatic && Math.abs(h1 - h2) > 180) h += h < 180 ? 180 : -180;
  const l = (l1 + l2) / 2;
  const c = (c1 + c2) / 2;
  const t = 1 - 0.17 * cos(h - 30) + 0.24 * cos(2 * h) + 0.32 * cos(3 * h + 6) - 0.20 * cos(4 * h - 63);
  const dl = (l2 - l1) / (1 + 0.015 * (l - 50) ** 2 / Math.sqrt(20 + (l - 50) ** 2));
  const dc = (c2 - c1) / (1 + 0.045 * c);
  const dH = 2 * Math.sqrt(c1 * c2) * sin(dh / 2) / (1 + 0.015 * c * t);
  const rotation = -2 * chromaFactor(c) * sin(60 * Math.exp(-(((h - 275) / 25) ** 2)));
  return Math.sqrt(dl ** 2 + dc ** 2 + dH ** 2 + rotation * dc * dH);
}

it("matches published CIEDE2000 examples for blue and neutral samples", () => {
  expect(deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 4);
  expect(deltaE([50, 0, 0], [50, -1, 2])).toBeCloseTo(2.3669, 4);
});

it.each(["light", "dark"] as const)("keeps every pair of %s coats at least 15 apart", theme => {
  const tokens = readFileSync(createRequire(import.meta.url).resolve("@tangle-network/brand/styles/tokens.css"), "utf8");
  const names = new Set(Array.from({ length: 1000 }, (_, i) => creatureFor(`agent-${i}`).body));
  const palette = [...names].map(name => {
    const pair = tokens.match(new RegExp(`--identicon-${name}: light-dark\\((#[\\da-f]{6}), (#[\\da-f]{6})\\)`));
    expect(pair, name).toBeTruthy();
    return { name, lab: lab(pair![theme === "light" ? 1 : 2]) };
  });
  for (const [i, first] of palette.entries()) {
    for (const other of palette.slice(i + 1)) {
      expect(deltaE(first.lab, other.lab), `${first.name} / ${other.name}`).toBeGreaterThanOrEqual(15);
    }
  }
});
