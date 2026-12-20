import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { blockIn, blocksIn, compositeOver, contrastRatio, declIn, hexIn, hslIn, hslToRgb, oklchLightness, resolveIn } from "./css-test-utils";

/**
 * The surface ladder and the interaction palette.
 *
 * A card, a card in a card and a field each need their own step from the plane
 * they sit on, or the page reads as one flat sheet with text on it: that was
 * Hospitality's "everything is on the same background" and "the search bar is
 * the same colour as the background". The ladder is specified in OKLCH
 * lightness (x100); the numbers below are ROOT-SPEC section (a), and a change
 * to them is a design decision, not a refactor.
 */
const read = (name: string) => readFileSync(path.resolve(import.meta.dirname, name), "utf8");
const tokens = read("tokens.css");
const themes = read("named-themes.css");
const rules = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const light = blockIn(themes, '[data-theme="hospitality"]:where(:not(.dark))');
const dark = blockIn(themes, '.dark[data-theme="hospitality"]');

/** A token as RGB, whether it is declared as an `H S% L%` triple or a hex. */
function rgbOf(css: string, token: string) {
  return /^#/.test(declIn(css, token)) ? hexIn(css, token) : hslToRgb(hslIn(css, token));
}
const L = (css: string, token: string) => oklchLightness(rgbOf(css, token));

const ladder: Array<[role: string, token: string, light: number, dark: number]> = [
  ["page", "hsl-background", 91.6, 16.9],
  ["sidebar", "sidebar-background", 96.9, 21.6],
  ["card", "hsl-card", 100, 31.1],
  ["raised", "hsl-raised", 95.6, 37.9],
  ["raised-2", "hsl-raised-2", 100, 43.9],
  ["popover", "hsl-popover", 100, 42.0],
  ["well on page", "well-page", 100, 12.4],
  ["well in card", "well-card", 94.9, 12.4],
  ["well in raised", "well-raised", 100, 22.1],
  ["well in raised-2", "well-raised-2", 94.9, 22.1],
  ["hairline", "hsl-border", 85.0, 42.0],
  ["field border", "field-border", 60.0, 68.3],
];

describe("Hospitality surface ladder", () => {
  for (const [role, token, lightL, darkL] of ladder) {
    it(`${role} (--${token}) lands at L ${lightL} light / ${darkL} dark`, () => {
      expect(L(light, token)).toBeCloseTo(lightL, 0);
      expect(L(dark, token)).toBeCloseTo(darkL, 0);
    });
  }

  // Each plane against the one it is placed on. 3 points is the probe's
  // flat-on-parent threshold; every step here clears 4.4.
  const steps: Array<[child: string, parent: string]> = [
    ["sidebar-background", "hsl-background"],
    ["hsl-card", "hsl-background"],
    ["hsl-raised", "hsl-card"],
    ["hsl-raised-2", "hsl-raised"],
    ["well-page", "hsl-background"],
    ["well-card", "hsl-card"],
    ["well-raised", "hsl-raised"],
    ["well-raised-2", "hsl-raised-2"],
  ];
  it.each([
    ["light", light],
    ["dark", dark],
  ])("never puts a plane or a well within 3 L points of its parent in %s", (_mode, css) => {
    for (const [child, parent] of steps) {
      expect(Math.abs(L(css, child) - L(css, parent)), `${child} on ${parent}`).toBeGreaterThanOrEqual(4.4);
    }
  });

  it("sinks every dark well below the plane it sits on", () => {
    for (const [well, parent] of steps.filter(([child]) => child.startsWith("well"))) {
      expect(L(dark, well), `${well} under ${parent}`).toBeLessThan(L(dark, parent));
    }
  });

  it("separates the dark card from the page at about 1.5:1", () => {
    expect(contrastRatio(rgbOf(dark, "hsl-card"), rgbOf(dark, "hsl-background"))).toBeGreaterThanOrEqual(1.45);
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ])("draws a field border that clears 3:1 against the card and the well in %s (WCAG 1.4.11)", (_mode, css) => {
    const border = rgbOf(css, "field-border");
    expect(contrastRatio(border, rgbOf(css, "hsl-card")), "on the card").toBeGreaterThanOrEqual(3);
    expect(contrastRatio(border, rgbOf(css, "well-card")), "on the well in a card").toBeGreaterThanOrEqual(3);
    // A field in a card in a card sits on the raised plane: production measured
    // the dark Select edge at 2.99:1 there before #939c94.
    expect(contrastRatio(border, rgbOf(css, "hsl-raised")), "on the raised plane").toBeGreaterThanOrEqual(3);
    expect(declIn(css, "border-strong")).toBe(declIn(css, "field-border"));
  });

  it.each([
    ["light", light, 4.5],
    ["dark", dark, 4.5],
  ])("keeps muted text readable from the page up to the popover in %s", (_mode, css, floor) => {
    const muted = rgbOf(css, "hsl-muted-foreground");
    for (const plane of ["hsl-background", "hsl-card", "hsl-raised", "hsl-popover"]) {
      expect(contrastRatio(muted, rgbOf(css, plane)), `muted on ${plane}`).toBeGreaterThanOrEqual(floor);
    }
    expect(declIn(css, "text-dim")).toBe(declIn(css, "text-muted"));
  });

  it("lifts dark raised planes with a top highlight and leaves light planes to the shadow", () => {
    expect(declIn(dark, "edge-highlight")).toBe("inset 0 1px 0 rgba(255, 255, 255, 0.06)");
    expect(declIn(light, "edge-highlight")).toBe("0 0 0 0 transparent");
    for (const css of [light, dark]) {
      for (const token of ["shadow-card", "shadow-raised", "shadow-well"]) {
        expect(declIn(css, token), `--${token}`).not.toBe("none");
      }
    }
  });
});

describe("Hospitality status surfaces (StatusPill tones)", () => {
  // ROOT-SPEC section (c). A status box must never read as a flat card: light
  // fills sit at L 91-93, at least 7 under the white card; dark fills at L 37-38,
  // about 6 over the card (the specified fills measure 5.9-6.8). Hue stays the
  // meaning.
  const hue = ([r, g, b]: [number, number, number]) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min) return 0;
    const d = max - min;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  const families: Record<string, (h: number) => boolean> = {
    success: (h) => h >= 100 && h <= 170,
    warning: (h) => h >= 25 && h <= 50,
    danger: (h) => h <= 10 || h >= 350,
    neutral: () => true,
  };
  for (const tone of ["success", "warning", "danger", "neutral"]) {
    it.each([
      ["light", light],
      ["dark", dark],
    ])(`${tone}: text clears 5:1 on its fill, and the fill steps off the card, in %s`, (mode, css) => {
      const bg = hexIn(css, `surface-${tone}-bg`);
      const text = hexIn(css, `surface-${tone}-text`);
      expect(contrastRatio(text, bg)).toBeGreaterThanOrEqual(5);
      const step = oklchLightness(bg) - L(css, "hsl-card");
      if (mode === "light") {
        expect(oklchLightness(bg)).toBeGreaterThanOrEqual(90.5);
        expect(oklchLightness(bg)).toBeLessThanOrEqual(93.5);
        expect(step).toBeLessThanOrEqual(-7);
      } else {
        expect(oklchLightness(bg)).toBeGreaterThanOrEqual(36.5);
        expect(oklchLightness(bg)).toBeLessThanOrEqual(38.5);
        expect(step).toBeGreaterThanOrEqual(5.8);
      }
      expect(families[tone]!(hue(text)), `${tone} text hue ${hue(text).toFixed(0)}`).toBe(true);
      hexIn(css, `surface-${tone}-border`);
    });
  }
});

describe("shared surface context and interaction tokens (tokens.css)", () => {
  const css = rules(tokens);
  const shared = css.match(/([^{}]*)\{\s*--hsl-raised:[^}]*\}/);
  const body = shared?.[0] ?? "";

  it("is declared on every scope that can redefine the ring or the ladder", () => {
    expect(shared, "the shared surface rule").not.toBeNull();
    for (const scope of [":root", ".dark", ".light", "[data-sandbox-ui]", "[data-sandbox-theme]", "[data-theme]"]) {
      expect(shared![1]).toContain(scope);
    }
  });

  it("takes the raised planes from the spine's own L3 and L4 (values: the canonical suite below)", () => {
    expect(declIn(body, "hsl-raised")).toBe("var(--hsl-secondary)");
    expect(declIn(body, "hsl-raised-2")).toBe("var(--hsl-popover)");
    expect(declIn(body, "well")).toBe("var(--well-page)");
    // Dark wells are ladder planes, so the ink solver has already proved every text tier on them.
    expect(declIn(body, "well-page")).toBe("hsl(var(--hsl-card))");
    expect(declIn(body, "well-card")).toBe("hsl(var(--hsl-raised))");
    expect(declIn(body, "well-raised")).toBe("hsl(var(--hsl-popover))");
    expect(declIn(body, "well-raised-2")).toBe("hsl(var(--hsl-raised))");
    expect(declIn(body, "well-overlay")).toBe("hsl(var(--hsl-raised))");
    expect(declIn(body, "shadow-raised")).toBe("var(--shadow-card)");
    // A shadow token joins a comma list; "none" would void the list.
    expect(declIn(body, "shadow-well")).toBe("0 0 0 0 transparent");
  });

  it("paints hover, selected and press as layers of the ink, and draws no glow", () => {
    // The ink at a fixed opacity is one step off whatever plane it lands on. A
    // solid surface colour is one step off one plane only: --hsl-accent is the
    // page colour in light, so hover:bg-accent on a card painted a page-coloured hole.
    expect(declIn(body, "state-hover")).toBe("hsl(var(--hsl-foreground) / 0.06)");
    expect(declIn(body, "state-selected")).toBe("hsl(var(--hsl-foreground) / 0.08)");
    expect(declIn(body, "state-pressed")).toBe("hsl(var(--hsl-foreground) / 0.1)");
    expect(declIn(body, "ix-hover-bg")).toBe("var(--state-hover)");
    expect(declIn(body, "ix-sel-bg")).toBe("hsl(var(--hsl-ring) / 0.18)");
    expect(declIn(body, "ix-sel-ring")).toBe("hsl(var(--hsl-ring) / 0.85)");
    expect(declIn(body, "ix-hover-border")).toBe("color-mix(in oklab, var(--field-border), hsl(var(--hsl-foreground)) 35%)");
    // Focus is a ring for the keyboard only: no hover halo, press glow or after-click ring.
    for (const gone of ["ix-hover", "ix-press", "ix-after"]) expect(tokens).not.toMatch(new RegExp(`--${gone}:`));
    const lightLayers = css.match(/([^{}]*)\{\s*--ix-sel-bg:\s*hsl\(var\(--hsl-ring\) \/ 0\.13\);\s*--state-hover:\s*hsl\(var\(--hsl-foreground\) \/ 0\.07\);\s*--state-selected:\s*hsl\(var\(--hsl-foreground\) \/ 0\.1\);\s*--state-pressed:\s*hsl\(var\(--hsl-foreground\) \/ 0\.12\);[^{}]*\}/);
    expect(lightLayers, "light state-layer override").not.toBeNull();
    expect(lightLayers![1]).toContain('[data-theme="hospitality"]:where(:not(.dark))');
    expect(lightLayers![1]).toContain(".light");
  });

  it.each([
    ["dark", ".dark", { hover: 0.06, selected: 0.08 }],
    ["light", ".light", { hover: 0.07, selected: 0.1 }],
  ] as const)("steps every %s plane at least 1.1:1 on hover and keeps muted ink at 4.5:1 on it", (_mode, selector, alphas) => {
    const spine = blockIn(tokens, selector);
    const ink = hslToRgb(hslIn(spine, "hsl-foreground"));
    const muted = hslToRgb(hslIn(spine, "hsl-muted-foreground"));
    for (const plane of ["hsl-background", "hsl-input", "hsl-card", "hsl-secondary", "hsl-popover"]) {
      const bg = hslToRgb(hslIn(spine, plane));
      for (const [state, alpha] of Object.entries(alphas)) {
        const layer = compositeOver(ink, bg, alpha);
        expect(contrastRatio(layer, bg), `${state} on --${plane}`).toBeGreaterThanOrEqual(1.1);
        expect(contrastRatio(muted, layer), `muted ink on ${state} --${plane}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("names the four surface roles on the spine's planes", () => {
    expect(declIn(body, "surface-chrome")).toBe("hsl(var(--hsl-background))");
    expect(declIn(body, "surface-content")).toBe("hsl(var(--hsl-card))");
    expect(declIn(body, "surface-sunken")).toBe("var(--well-card)");
    expect(declIn(body, "surface-overlay")).toBe("hsl(var(--hsl-popover))");
  });

  it("re-declares --card and --well per card level, keyed only on the Card primitive", () => {
    const level = (selector: string) => blockIn(tokens, selector);
    const one = level('[data-slot="card"] :where(*)');
    expect(declIn(one, "card")).toBe("var(--hsl-raised)");
    expect(declIn(one, "well")).toBe("var(--well-card)");
    const two = level('[data-slot="card"] [data-slot="card"] :where(*)');
    expect(declIn(two, "card")).toBe("var(--hsl-raised-2)");
    expect(declIn(two, "well")).toBe("var(--well-raised)");
    const three = level('[data-slot="card"] [data-slot="card"] [data-slot="card"] :where(*)');
    expect(declIn(three, "well")).toBe("var(--well-raised-2)");
    // A dialog, alert dialog or popover is the top plane: its fields take the overlay well.
    // The rule comes before the card rules, so a card inside a dialog still re-declares its own.
    const overlay = level('[role="alertdialog"] :where(*)');
    expect(declIn(overlay, "well")).toBe("var(--well-overlay)");
    expect(css.indexOf('[role="dialog"] :where(*)')).toBeLessThan(css.indexOf('[data-slot="card"] :where(*)'));
    // Never an app class: the rule is the brand's, the adoption is the Card's.
    const contextSelectors = [...css.matchAll(/([^{}]*\[data-slot="card"\][^{}]*)\{/g)].map((m) => m[1]);
    expect(contextSelectors.length).toBe(3);
    for (const selector of contextSelectors) expect(selector).not.toMatch(/\.[a-z]/);
  });

  it("declares every ladder token in both Hospitality modes", () => {
    for (const css of [light, dark]) {
      for (const token of [
        "hsl-raised", "hsl-raised-2", "well-page", "well-card", "well-raised", "well-raised-2",
        "field-border", "edge-highlight", "shadow-card", "shadow-raised", "shadow-well",
      ]) {
        expect(css, `--${token}`).toMatch(new RegExp(`--${token}:`));
      }
    }
  });
});

describe("Canonical surface ladder (the spine: :root, .dark, .light, dark, light, tangle-dark)", () => {
  // Raised levels painted the card and every well was one value,
  // so a card in a card, and a field in it, read as the plane they sat on.
  const css = rules(tokens);
  const ladderRule = (selector: string) => {
    const block = blocksIn(tokens, selector).find((b) => /--well-page:/.test(b));
    if (!block) throw new Error(`no ladder rule under ${selector}`);
    return block;
  };
  const shared = ladderRule("[data-theme]");
  const lightRule = ladderRule('[data-theme$="-light"]');
  const DARK = [shared, blockIn(tokens, ".dark")];
  const LIGHT = [lightRule, shared, blockIn(tokens, ".light")];

  type Rgb = [number, number, number];
  const toLab = (rgb: Rgb) => {
    const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const [r, g, b] = rgb.map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const fromLab = ([L, a, b]: number[]): Rgb => {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const enc = (c: number) => 255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
    return [enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
  };
  /** `color-mix(in oklab, a, b <t>)`. */
  const mix = (a: Rgb, b: Rgb, t: number) => fromLab(toLab(a).map((v, i) => v * (1 - t) + toLab(b)[i] * t));
  /** A token as the browser paints it, including the `page + 30% black` well. */
  const rgb = (sources: string[], token: string): Rgb => {
    const recess = /^color-mix\(in oklab, hsl\(var\(--([a-z0-9-]+)\)\) (\d+)%, black\)$/.exec(resolveIn(sources, token));
    if (recess) return mix(rgb(sources, recess[1]!), [0, 0, 0], 1 - Number(recess[2]) / 100);
    return hexIn(sources, token);
  };
  const Lof = (sources: string[], token: string) => oklchLightness(rgb(sources, token));

  const ladder: Array<[role: string, token: string, light: number, dark: number]> = [
    ["page", "hsl-background", 94.9, 15.0],
    ["card", "hsl-card", 100, 21.7],
    ["raised", "hsl-raised", 95.2, 26.6],
    ["raised-2", "hsl-raised-2", 100, 31.6],
    ["popover", "hsl-popover", 100, 31.6],
    ["well on page", "well-page", 100, 21.7],
    ["well in card", "well-card", 94.9, 26.6],
    ["well in raised", "well-raised", 100, 31.6],
    ["well in raised-2", "well-raised-2", 94.9, 26.6],
    ["well in an overlay", "well-overlay", 100, 26.6],
    ["hairline", "hsl-border", 83.5, 34.1],
  ];
  for (const [role, token, lightL, darkL] of ladder) {
    it(`${role} (--${token}) lands at L ${lightL} light / ${darkL} dark`, () => {
      expect(Lof(LIGHT, token)).toBeCloseTo(lightL, 0);
      expect(Lof(DARK, token)).toBeCloseTo(darkL, 0);
    });
  }

  const steps: Array<[child: string, parent: string]> = [
    ["hsl-card", "hsl-background"],
    ["hsl-raised", "hsl-card"],
    ["hsl-raised-2", "hsl-raised"],
    ["well-page", "hsl-background"],
    ["well-card", "hsl-card"],
    ["well-raised", "hsl-raised"],
    ["well-raised-2", "hsl-raised-2"],
  ];
  it.each([
    ["light", LIGHT],
    ["dark", DARK],
  ])("steps every plane and well at least 4.4 L off its parent in %s", (_mode, sources) => {
    for (const [child, parent] of steps) {
      expect(Math.abs(Lof(sources, child) - Lof(sources, parent)), `${child} on ${parent}`).toBeGreaterThanOrEqual(4.4);
    }
  });

  it("orders dark as page, card, field, popover: a field is lighter than what holds it, never lighter than the popover", () => {
    // Drew, 19 Dec: form elements were the DARKEST thing on a dark page. The page
    // is darkest, a card is lighter, a field on it lighter again, and a popover
    // is the lightest plane; a field on the top plane steps one plane down.
    const popover = Lof(DARK, "hsl-popover");
    for (const [well, parent] of [["well-page", "hsl-background"], ["well-card", "hsl-card"], ["well-raised", "hsl-raised"]]) {
      expect(Lof(DARK, well!), `${well} over ${parent}`).toBeGreaterThan(Lof(DARK, parent!));
    }
    for (const well of ["well-page", "well-card", "well-raised", "well-raised-2", "well-overlay"]) {
      expect(Lof(DARK, well), `${well} under the popover`).toBeLessThanOrEqual(popover + 0.05);
    }
    for (const well of ["well-raised-2", "well-overlay"]) {
      expect(popover - Lof(DARK, well), `${well} on the top plane`).toBeGreaterThanOrEqual(4.4);
    }
    expect(Lof(DARK, "hsl-background")).toBeLessThan(Lof(DARK, "hsl-card"));
    expect(Lof(DARK, "hsl-card")).toBeLessThan(Lof(DARK, "well-card"));
    expect(Lof(DARK, "well-card")).toBeLessThan(popover);
  });

  it("leaves light fields where they were: the opposite step from the parent, white in a dialog", () => {
    expect(declIn(lightRule, "well-page")).toBe("hsl(var(--hsl-card))");
    expect(declIn(lightRule, "well-card")).toBe("hsl(var(--hsl-background))");
    expect(declIn(lightRule, "well-raised")).toBe("hsl(var(--hsl-card))");
    expect(declIn(lightRule, "well-raised-2")).toBe("var(--well-card)");
    expect(declIn(lightRule, "well-overlay")).toBe("var(--well-page)");
  });

  it.each([
    ["light", LIGHT],
    ["dark", DARK],
  ])("keeps placeholder (dim) and muted ink at 4.5:1 on every field well in %s", (_mode, sources) => {
    for (const well of ["well-page", "well-card", "well-raised", "well-raised-2", "well-overlay"]) {
      for (const ink of ["text-dim", "text-muted"]) {
        expect(contrastRatio(rgb(sources, ink), rgb(sources, well)), `--${ink} on --${well}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each([
    ["light", LIGHT, 0.06, 2.3],
    ["dark", DARK, 0.07, 1.9],
  ])("washes a field over any plane in %s: one step off it, placeholder and muted ink at 4.5:1, a soft edge", (_mode, sources, alpha, edgeFloor) => {
    // Drew, 20 Dec: "flat white on white with black borders". A field on a hand-painted white panel took the page well,
    // which is white, behind a 3.7:1 border. The fill is now the ink washed over whatever holds the field.
    expect(declIn(shared, "field-fill")).toBe("light-dark(hsl(var(--hsl-foreground) / 0.06), hsl(var(--hsl-foreground) / 0.07))");
    expect(declIn(shared, "field-edge")).toBe("color-mix(in oklab, hsl(var(--hsl-border)), hsl(var(--hsl-foreground)) 24%)");
    const ink = rgb(sources, "hsl-foreground");
    const edge = mix(rgb(sources, "hsl-border"), ink, 0.24);
    const border = mix(rgb(sources, "hsl-border"), ink, 0.38);
    for (const plane of ["hsl-background", "hsl-card", "hsl-raised", "hsl-popover"]) {
      const under = rgb(sources, plane);
      const fill = compositeOver(ink, under, alpha);
      expect(Math.abs(oklchLightness(fill) - oklchLightness(under)), `fill over ${plane}`).toBeGreaterThanOrEqual(3.5);
      for (const text of ["text-dim", "text-muted"]) {
        expect(contrastRatio(rgb(sources, text), fill), `--${text} on the fill over ${plane}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrastRatio(edge, under), `edge on ${plane}`).toBeGreaterThanOrEqual(edgeFloor);
      expect(contrastRatio(edge, under), `edge quieter than the field border on ${plane}`).toBeLessThan(contrastRatio(border, under));
    }
  });

  it("lifts dark planes with a top highlight and leaves light planes to the shadow", () => {
    expect(declIn(shared, "edge-highlight")).toBe("inset 0 1px 0 rgba(255, 255, 255, 0.06)");
    expect(declIn(lightRule, "edge-highlight")).toBe("0 0 0 0 transparent");
  });

  it("draws every line with one hairline: 1.5:1 on the dark card and still seen on the raised plane", () => {
    for (const sources of [LIGHT, DARK]) {
      for (const alias of ["border-subtle", "border-default", "md3-outline-variant"]) {
        expect(hexIn(sources, alias), `--${alias}`).toEqual(hexIn(sources, "hsl-border"));
      }
    }
    expect(contrastRatio(rgb(DARK, "hsl-border"), rgb(DARK, "hsl-card"))).toBeGreaterThanOrEqual(1.45);
    expect(contrastRatio(rgb(DARK, "hsl-border"), rgb(DARK, "hsl-raised"))).toBeGreaterThanOrEqual(1.25);
    expect(contrastRatio(rgb(LIGHT, "hsl-border"), rgb(LIGHT, "hsl-background"))).toBeGreaterThanOrEqual(1.4);
  });

  it.each([
    ["dark", DARK],
    ["light", LIGHT],
  ])("draws a field border that clears 3:1 on the page, card and raised plane in %s (WCAG 1.4.11)", (_mode, sources) => {
    // 38% of the ink: the ink retune of the state-layer release kept this hairline where it was.
    expect(declIn(shared, "field-border")).toBe("color-mix(in oklab, hsl(var(--hsl-border)), hsl(var(--hsl-foreground)) 38%)");
    const border = mix(rgb(sources, "hsl-border"), rgb(sources, "hsl-foreground"), 0.38);
    for (const plane of ["hsl-background", "hsl-card", "hsl-raised"]) {
      expect(contrastRatio(border, rgb(sources, plane)), `on --${plane}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("gives every named theme its own raised planes and wells", () => {
    for (const body of rules(themes).matchAll(/[^{}]*\{([^{}]*--hsl-background:[^{}]*)\}/g)) {
      const own = body[1]!;
      expect(declIn(own, "hsl-raised")).toBe("var(--hsl-secondary)");
      expect(resolveIn(own, "hsl-raised"), "raised must differ from the card").not.toBe(resolveIn(own, "hsl-card"));
      for (const role of ["well-page", "well-card", "well-raised", "well-raised-2"]) {
        expect(own, role).toContain(`--${role}:`);
      }
    }
  });

  it("lifts every named dark theme's fields one plane over what holds them, never past the popover", () => {
    const own = (selector: string) => blocksIn(themes, selector).find((b) => /--hsl-background:/.test(b))!;
    const named = ["aubergine", "arena", "super", "agents"].map((name) => [name, own(`[data-theme="${name}"]`)] as const);
    for (const name of ["intelligence", "website"]) named.push([name, own(`.dark[data-theme="${name}"]`)]);
    for (const [name, block] of named) {
      expect(block, name).toBeDefined();
      const sources = [block, shared, blockIn(tokens, ".dark")];
      const popover = Lof(sources, "hsl-popover");
      for (const [well, parent] of [["well-page", "hsl-background"], ["well-card", "hsl-card"], ["well-raised", "hsl-raised"]]) {
        expect(Lof(sources, well!) - Lof(sources, parent!), `${name}: ${well} over ${parent}`).toBeGreaterThanOrEqual(4.4);
      }
      for (const well of ["well-page", "well-card", "well-raised", "well-raised-2"]) {
        expect(Lof(sources, well), `${name}: ${well} under the popover`).toBeLessThanOrEqual(popover + 0.05);
        expect(contrastRatio(rgb(sources, "text-dim"), rgb(sources, well)), `${name}: dim ink on ${well}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });});

describe("Inset workspace backdrop (canonical themes)", () => {
  // sandbox-ui WorkspaceSurface / WorkspaceLayout surface="inset" paint the
  // panel with the page colour on a --md3-surface-dim gutter. In dark the two
  // were 2.2 L apart (#0a0a14 on #060610), so every page on the shared panel
  // failed surface-ladder card-step on Creative production.
  const DARK = blockIn(tokens, ".dark");
  const LIGHT = blockIn(tokens, ".light");
  it.each([
    ["dark", () => DARK],
    ["light", () => LIGHT],
  ])("steps the panel at least 3 L off its backdrop in %s", (_mode, css) => {
    const panel = oklchLightness(hslToRgb(hslIn(css(), "hsl-background")));
    const backdrop = oklchLightness(hexIn(css(), "md3-surface-dim"));
    expect(Math.abs(panel - backdrop)).toBeGreaterThanOrEqual(3);
  });
  it("keeps the dark floor tokens equal, as their comment says", () => {
    expect(hexIn(DARK, "md3-surface-dim")).toEqual(hexIn(DARK, "md3-surface-container-lowest"));
  });
});
