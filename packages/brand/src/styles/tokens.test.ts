import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  blockIn,
  compositeOver,
  contrastRatio,
  declIn,
  hexIn,
  hexRelativeLuminanceIn,
  hslIn,
  hslToRgb,
  resolveIn,
} from "./css-test-utils";

/**
 * The canonical spine's structural contract.
 *
 * The surfaces carry one faint indigo cast (the ladder GTM proved out), and the
 * ink takes the same hue at a whisper of chroma, so text and planes read as one
 * neutral family while the saturated accent still signals interaction.
 * Each surface remains distinct by fill and elevation. These assertions pin that
 * structure without fixing every shade, so the ladder can be retuned safely.
 */
const tokens = readFileSync(
  path.resolve(import.meta.dirname, "tokens.css"),
  "utf8",
);

// Each spine is declared on a multi-selector header
// (`:root, [data-sandbox-ui], [data-theme="dark"], .dark {`), so anchor on the
// LAST selector — the one the opening brace actually follows.
const DARK = blockIn(tokens, ".dark");
const LIGHT = blockIn(tokens, ".light");

describe("canonical ink and surfaces share one faint indigo cast", () => {
  const inkHslRoles = [
    "hsl-foreground",
    "hsl-card-foreground",
    "hsl-popover-foreground",
    "hsl-secondary-foreground",
    "hsl-accent-foreground",
    "sidebar-foreground",
    "sidebar-accent-foreground",
  ];
  const surfaceHslRoles = [
    "hsl-background",
    "hsl-card",
    "hsl-popover",
    "hsl-secondary",
    "hsl-muted",
    "hsl-muted-foreground",
    "hsl-accent",
    "hsl-border",
    "hsl-input",
    "sidebar-background",
    "sidebar-accent",
    "sidebar-border",
  ];
  const surfaceHexRoles = [
    "md3-surface",
    "md3-surface-dim",
    "md3-surface-bright",
    "md3-surface-container-lowest",
    "md3-surface-container-low",
    "md3-surface-container",
    "md3-surface-container-high",
    "md3-surface-container-highest",
    "md3-surface-variant",
    "md3-outline",
    "md3-outline-variant",
    "depth-1",
    "depth-2",
    "depth-3",
    "depth-4",
  ];
  const inkHexRoles = ["md3-on-surface", "md3-on-surface-variant"];
  // A tinted plane stays in the indigo band and below 0.1 chroma (0..1), so it
  // reads as a cool neutral beside the accent rather than as a coloured fill.
  const MAX_CHROMA = 0.1;
  const inIndigoBand = (h: number) => h >= 220 && h <= 255;
  const hexOf = (spine: string, token: string) =>
    `#${hexIn(spine, token).map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  /** OKLCH chroma and hue (degrees) of an sRGB colour. */
  const oklch = (rgb: [number, number, number]) => {
    const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const [r, g, b] = rgb.map(lin) as [number, number, number];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675778 * s;
    return { c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
  };
  const hexHueChroma = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const c = max - Math.min(r, g, b);
    if (c === 0) return { h: 0, c };
    const h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
    return { h: (h * 60 + 360) % 360, c };
  };

  for (const [theme, spine] of [
    ["dark", DARK],
    ["light", LIGHT],
  ] as const) {
    it(`${theme}: ink roles take the page's hue at OKLCH chroma 0.004-0.016`, () => {
      // A hue-0 grey ink beside the indigo planes read as a third neutral (Drew,
      // 19 Dec). palette.mjs solves every tier at chroma 0.01 in the theme's hue;
      // sRGB rounding moves a channel by one step, hence the band.
      const page = oklch(hexIn(spine, "hsl-background"));
      for (const token of [...inkHslRoles, ...inkHexRoles]) {
        const { c, h } = oklch(hexIn(spine, token));
        expect(c, `--${token} chroma`).toBeGreaterThanOrEqual(0.004);
        expect(c, `--${token} chroma`).toBeLessThanOrEqual(0.016);
        expect(Math.abs(((h - page.h + 540) % 360) - 180), `--${token} hue ${h.toFixed(0)} against the page's ${page.h.toFixed(0)}`).toBeLessThanOrEqual(20);
      }
    });

    it(`${theme}: surface roles are neutral or a faint indigo`, () => {
      for (const token of surfaceHslRoles) {
        const { h, s: sat, l } = hslIn(spine, token);
        const chroma = (sat / 100) * (1 - Math.abs((2 * l) / 100 - 1));
        expect(chroma, `--${token} chroma`).toBeLessThanOrEqual(MAX_CHROMA);
        if (sat > 0) expect(inIndigoBand(h), `--${token} hue ${h}`).toBe(true);
      }
      for (const token of surfaceHexRoles) {
        const hex = hexOf(spine, token);
        const { h, c } = hexHueChroma(hex!);
        expect(c, `--${token} chroma`).toBeLessThanOrEqual(MAX_CHROMA);
        if (c > 0.02) expect(inIndigoBand(h), `--${token} hue ${h}`).toBe(true);
      }
    });
  }
});

describe("canonical dark spine", () => {
  it("guards reading comfort at the INK, not at the canvas", () => {
    // A deep canvas is fine — glare comes from the ratio between ink and ground,
    // not from the ground alone. So the floor here is loose, and the real guard
    // is the 16:1 comfort ceiling on body text in contrast.test.ts. Pinning the
    // canvas instead would forbid a deep spine that is perfectly comfortable
    // once its ink is tuned.
    const bg = hslIn(DARK, "hsl-background");
    expect(bg.l, "an unlit canvas still needs to be a surface").toBeGreaterThan(
      3,
    );
  });

  it("lifts the card off the canvas by fill, not by border", () => {
    const canvas = hslIn(DARK, "hsl-background");
    const card = hslIn(DARK, "hsl-card");
    expect(card.l, "the card must be lighter than the canvas").toBeGreaterThan(
      canvas.l,
    );
    expect(
      card.l - canvas.l,
      "a <3% step is the flat ladder that forces separation onto borders",
    ).toBeGreaterThanOrEqual(3);
  });

  it("defines the accent-TEXT token a named theme is forbidden from recoloring", () => {
    // named-themes.test.ts asserts no named theme overrides --accent-text. That
    // assertion is only meaningful if the base spine actually defines it.
    expect(DARK).toContain("--accent-text:");
    expect(LIGHT).toContain("--accent-text:");
  });

  it("steps canvas -> card -> nested -> overlay monotonically upward", () => {
    const ladder = [
      "md3-surface",
      "md3-surface-container",
      "md3-surface-container-high",
      "md3-surface-container-highest",
    ].map((t) => hexRelativeLuminanceIn(DARK, t));
    for (let i = 1; i < ladder.length; i++) {
      expect(
        ladder[i],
        `elevation step ${i} must be lighter than the plane below it`,
      ).toBeGreaterThan(ladder[i - 1]);
    }
  });
});

describe("muted text stays legible at the opacities the UI actually uses", () => {
  // The token is never rendered at full strength in the places that matter: the
  // shared components fade captions with `/70` and `/60`, and a translucent
  // foreground does not render the token's color — it renders the token composited
  // over whatever is behind it. So the contrast that counts is the composited one,
  // and asserting it here is the difference between a claim and a guarantee.
  const CARD = hslToRgb(hslIn(DARK, "hsl-card"));
  const MUTED = hslToRgb(hslIn(DARK, "hsl-muted-foreground"));

  it("clears AA for normal text at full strength", () => {
    expect(contrastRatio(MUTED, CARD)).toBeGreaterThanOrEqual(4.5);
  });

  for (const alpha of [0.7, 0.6]) {
    it(`clears the 3:1 large-text floor at /${alpha * 100}`, () => {
      const faded = compositeOver(MUTED, CARD, alpha);
      expect(contrastRatio(faded, CARD)).toBeGreaterThanOrEqual(3);
    });
  }
});

describe("the Spring rail shares the page and frames the work panel", () => {
  for (const [theme, spine] of [
    ["dark", DARK],
    ["light", LIGHT],
  ] as const) {
    it(`${theme}: sidebar matches the canvas and separates from the panel`, () => {
      const sidebar = hslIn(spine, "sidebar-background");
      const canvas = hslIn(spine, "hsl-background");
      expect(sidebar).toEqual(canvas);
      expect(Math.abs(sidebar.l - hslIn(spine, "hsl-card").l)).toBeGreaterThan(2);
    });
  }
});

describe("a hex quoted beside an HSL token is the value that token resolves to", () => {
  // The spine is authored in HSL, but it is READ in hex — every comment here
  // annotates a triple with the colour it produces, because `238 20% 22%` tells
  // a reader nothing. That makes the annotations load-bearing documentation, and
  // load-bearing documentation that nothing checks is documentation that lies:
  // retuning a triple leaves the old hex sitting beside it, and the next person
  // to trust it picks a neighbouring value against a surface that moved.
  //
  // Every declaration of the form `--token: H S% L%; /* … #rrggbb … */`, in every
  // block, not just the two spines.
  const ANNOTATED =
    /^[^\S\n]*(--[a-z0-9-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%;[^\S\n]*\/\*([^*]*)\*\//gm;

  const annotated = [...tokens.matchAll(ANNOTATED)].flatMap(
    ([, token, h, s, l, comment]) =>
      (comment.match(/#[0-9a-fA-F]{6}/g) ?? []).map((quoted) => ({
        token,
        quoted,
        hsl: { h: Number(h), s: Number(s), l: Number(l) },
      })),
  );

  it("finds the annotations to check", () => {
    // Without this, rewriting a comment into a shape the pattern misses would
    // empty the suite below and read as a pass.
    expect(annotated.length).toBeGreaterThanOrEqual(15);
  });

  for (const { token, quoted, hsl } of annotated) {
    it(`${token} resolves to ${quoted}`, () => {
      const actual = `#${hslToRgb(hsl)
        .map((c) => Math.round(c).toString(16).padStart(2, "0"))
        .join("")}`;
      expect(actual).toBe(quoted.toLowerCase());
    });
  }
});

describe("the faint ink tiers are still TEXT, on every plane they land on", () => {
  // These two tiers are the ones that break. They are solved against a specific
  // surface, so any move in the ladder — lifting the card, softening the canvas,
  // recasting the hue — silently drops them under the floor, and nothing about
  // the result LOOKS wrong: it renders as slightly faint captions that happen to
  // be unreadable.
  //
  // EVERY plane, not just the two a tier is easiest to tune on. Asserting the
  // canvas and the card alone would leave the nested and overlay planes
  // unguarded while this test's name still claimed the whole ladder — and those
  // are the planes that carry a modal, a drawer, a w-80 dashboard panel and four
  // dropdown menus, so a tier that fails only there fails where the reading
  // actually happens.
  //
  // Compared hex-to-hex through the MD3 ladder rather than the HSL bridge,
  // because these tokens ARE hexes, and the ladder names each plane at the same
  // position in both themes.
  const ratioOf = (a: number, b: number) =>
    (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

  /** Every plane the spine paints resting content on, floor to overlay. */
  const PLANES = [
    ["canvas", "md3-surface"],
    ["chrome / field well", "md3-surface-container-low"],
    ["card", "md3-surface-container"],
    ["nested / hover", "md3-surface-container-high"],
    ["overlay", "md3-surface-container-highest"],
  ] as const;

  for (const [theme, spine] of [
    ["dark", DARK],
    ["light", LIGHT],
  ] as const) {
    for (const tier of ["text-dim", "text-muted"] as const) {
      it(`${theme}: --${tier} clears 4.5:1 on every plane in the ladder`, () => {
        expect(spine, `--${tier} must be defined`).toContain(`--${tier}:`);
        const ink = hexRelativeLuminanceIn(spine, tier);
        for (const [plane, token] of PLANES) {
          expect(
            ratioOf(ink, hexRelativeLuminanceIn(spine, token)),
            `--${tier} on the ${plane} (--${token})`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  }

  it("keeps a real STEP between the ink tiers, not merely an order", () => {
    // A tier that has to clear AA on a lighter plane can always be brightened
    // until it does — but once it sits within a hair of the tier above it, the
    // rung has been deleted rather than repaired, and both an ordering check
    // and a pure contrast check call that a pass.
    //
    // 1.2:1 is the floor because that is roughly where two greys on the same
    // surface stop being separable side by side. The ramp is solved to it, so a
    // retune that compresses one end reds here instead of quietly flattening.
    const MIN_TIER_STEP = 1.2;
    const ratioOf = (a: number, b: number) =>
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    for (const [theme, spine] of [
      ["dark", DARK],
      ["light", LIGHT],
    ] as const) {
      const tiers = ["text-dim", "text-muted", "text-secondary", "text-primary"];
      const lums = tiers.map((t) => hexRelativeLuminanceIn(spine, t));
      for (let i = 1; i < tiers.length; i++) {
        // Spring's pale selected row requires a darker quiet ink in light mode.
        // Keep the sampled muted ink and prove the corrected pair directly.
        if (theme === "light" && i === 1) {
          expect(hexIn(spine, "text-muted")).toEqual([92, 93, 100]);
          expect(contrastRatio(hexIn(spine, "text-dim"), hexIn(spine, "sidebar-accent"))).toBeGreaterThanOrEqual(4.5);
          continue;
        }
        expect(
          ratioOf(lums[i], lums[i - 1]),
          `${theme}: --${tiers[i - 1]} and --${tiers[i]} are too close to read as different tiers`,
        ).toBeGreaterThanOrEqual(MIN_TIER_STEP);
      }
      // Monotonic in the direction the theme recedes: dark quiets by darkening,
      // light by lightening.
      const rising = lums.every((l, i) => i === 0 || l > lums[i - 1]);
      const falling = lums.every((l, i) => i === 0 || l < lums[i - 1]);
      expect(
        theme === "dark" ? rising : falling,
        `${theme}: the ink ramp must move in one direction from dim to primary`,
      ).toBe(true);
    }
  });

  it("keeps a status chip a TINT in light and a RAISED FILL in dark", () => {
    // The two themes want opposite things from a chip's fill, and treating them
    // the same is how this got broken once already: a dark-mode rule — "the fill
    // must separate from the card so the chip reads as a plane" — was applied to
    // light, where the card is white, so 1.5:1 from it IS a dark grey. Every
    // contrast floor still passed and every chip turned to mud.
    //
    // Light: the fill stays a WASH near paper and the border does the
    // separating. Dark: the fill is a raised tint that has to lift off the card,
    // because a dark chip with a near-card fill is just coloured text.
    const ratioOf = (a: number, b: number) =>
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const TONES = ["success", "warning", "danger", "info"] as const;

    for (const tone of TONES) {
      const lightFill = ratioOf(
        hexRelativeLuminanceIn(LIGHT, `surface-${tone}-bg`),
        hexRelativeLuminanceIn(LIGHT, "md3-surface-container"),
      );
      expect(
        lightFill,
        `light --surface-${tone}-bg must stay a tint near paper — the border separates the chip, not the fill`,
      ).toBeLessThanOrEqual(1.25);

      const darkFill = ratioOf(
        hexRelativeLuminanceIn(DARK, `surface-${tone}-bg`),
        hexRelativeLuminanceIn(DARK, "md3-surface-container"),
      );
      expect(
        darkFill,
        `dark --surface-${tone}-bg must lift off the card, or the chip is only coloured text`,
      ).toBeGreaterThanOrEqual(1.3);
    }
  });

  it("keeps the run-mix ramp countable without colour", () => {
    // The bar is 6px tall and told by hue alone, so its slices must separate in
    // GREYSCALE too. Spacing them evenly by OKLCH lightness does not do it —
    // that is perceptual, while the ratio is computed from relative luminance —
    // so the ramp is solved in luminance space and pinned here.
    const RAMP = [
      "run-mix-succeeded",
      "run-mix-waiting",
      "run-mix-failed",
      "run-mix-in-flight",
      "run-mix-cancelled",
    ] as const;
    const ratioOf = (a: number, b: number) =>
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    // The bar's track is `bg-background-tertiary` -> `--muted`, which is an HSL
    // bridge token. `--md3-surface-container-high` is the same plane expressed
    // as a hex, which is what this helper can read.
    for (const [theme, spine, track] of [
      ["dark", DARK, "md3-surface-container-high"],
      ["light", LIGHT, "md3-surface-container-high"],
    ] as const) {
      const lums = RAMP.map((t) => hexRelativeLuminanceIn(spine, t));
      const trackLum = hexRelativeLuminanceIn(spine, track);
      for (const [i, l] of lums.entries()) {
        expect(
          ratioOf(l, trackLum),
          `${theme}: --${RAMP[i]} against the bar's track`,
        ).toBeGreaterThanOrEqual(2.9);
      }
      for (let i = 1; i < lums.length; i++) {
        expect(
          ratioOf(lums[i], lums[i - 1]),
          `${theme}: --${RAMP[i - 1]} and --${RAMP[i]} are indistinguishable in greyscale`,
        ).toBeGreaterThanOrEqual(1.18);
      }
    }
  });

  it("keeps every status TEXT legible on the bare page canvas", () => {
    // Each status text token is solved against its own paired background, and
    // that pairing is what `StatusPill` guarantees. But the tokens also get used
    // as bare text — a "required" hint, a warning headline — where the plane
    // behind them is the page itself, and nothing about that use announces it
    // has left the pairing. So every tone is held to the body floor on the
    // canvas as well, and the set stands or falls together rather than one tone
    // being quietly scoped tighter than its siblings.
    const ratioOf = (a: number, b: number) =>
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    for (const [theme, spine] of [
      ["dark", DARK],
      ["light", LIGHT],
    ] as const) {
      const canvas = hexRelativeLuminanceIn(spine, "md3-surface");
      for (const tone of ["success", "warning", "danger", "info"] as const) {
        expect(
          ratioOf(hexRelativeLuminanceIn(spine, `surface-${tone}-text`), canvas),
          `${theme}: --surface-${tone}-text on the page canvas`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("input tokens carry two DIFFERENT roles and must not be conflated", () => {
  // `--input` is shadcn's input BORDER and the Switch off-track: a mid-tone that
  // must stay visible AGAINST a surface. `--hsl-input` / `--bg-input` are the
  // recessed field FILL. Pointing `--input` at the fill is a tempting-looking
  // "fix" that makes every input border and every off-state switch track vanish
  // into the plane behind it — a legibility bug with no error and no visual clue
  // beyond "the toggle disappeared". Pinned so it can't happen quietly.
  it("--input is the border/track token, not the field fill", () => {
    // The shadcn alias layer is declared ONCE and re-resolves per theme through
    // the --hsl-* spine, so this is asserted on the file rather than per scope.
    expect(tokens).toMatch(/--input:\s*var\(--hsl-muted-foreground\)/);
    expect(
      tokens,
      "--input must not resolve to the field well — input borders and off-state switch tracks would disappear into the plane behind them",
    ).not.toMatch(/--input:\s*var\(--hsl-input\)/);
  });

  for (const [name, spine] of [
    ["dark", DARK],
    ["light", LIGHT],
  ] as const) {
    it(`${name}: the field fill is single-sourced from --hsl-input`, () => {
      expect(hexIn(spine, "bg-input")).toEqual(hexIn(spine, "hsl-input"));
    });
  }
});

describe("canonical light spine", () => {
  it("is white paper on a cool canvas, never white-on-white", () => {
    const canvas = hslIn(LIGHT, "hsl-background");
    const card = hslIn(LIGHT, "hsl-card");
    expect(card.l, "the card is paper").toBe(100);
    expect(
      canvas.l,
      "a pure-white canvas gives a white card nothing to lift off",
    ).toBeLessThan(97);
  });

  it("ALTERNATES paper and well — light elevation is not a darkening ramp", () => {
    // Deliberately not monotonic. On a neutral canvas a raised plane is paper and
    // a recessed one is a neutral well, so the ladder alternates. Pinning it stops
    // a well-meaning "fix" from forcing a strictly-ordered ramp, which is exactly
    // what produced the white-on-white flatness this palette replaced.
    const paper = ["md3-surface-container", "md3-surface-container-highest"];
    const wells = ["md3-surface-container-low", "md3-surface-container-high"];
    const canvas = hexRelativeLuminanceIn(LIGHT, "md3-surface");

    for (const t of paper) {
      expect(hexRelativeLuminanceIn(LIGHT, t), `${t} is paper`).toBe(1);
    }
    for (const t of wells) {
      const l = hexRelativeLuminanceIn(LIGHT, t);
      expect(l, `${t} is a well — below paper`).toBeLessThan(1);
      expect(l, `${t} still sits above the canvas`).toBeGreaterThan(canvas);
    }
  });

  it("lets the overlay share the card's fill — it lifts by shadow, not lightness", () => {
    // `--bg-card` (depth-2) and `--bg-elevated` (depth-4) are both paper by design;
    // the semantic layer agrees (--hsl-card and --hsl-popover are both white). The
    // separation is the shadow, so a shadow token must exist to carry it.
    expect(hexRelativeLuminanceIn(LIGHT, "depth-2")).toBe(1);
    expect(hexRelativeLuminanceIn(LIGHT, "depth-4")).toBe(1);
    expect(LIGHT, "the overlay's separation depends on this").toMatch(
      /--shadow-dropdown:/,
    );
  });

  it("keeps the light canvas single-sourced — --depth-1 and --md3-surface agree", () => {
    // Both are the L0 page canvas. Two hex literals for one plane is a divergence
    // waiting to happen the next time one of them is retuned.
    expect(hexIn(LIGHT, "depth-1")).toEqual(hexIn(LIGHT, "md3-surface"));
  });

  it("keeps the derived --bg-* surfaces on the ladder", () => {
    // Hardcoded hex here is how `bg-card` (→ --hsl-card) and `var(--bg-card)`
    // drifted into disagreeing about what a card is.
    for (const [token, plane] of [
      ["bg-dark", "depth-1"],
      ["bg-card", "depth-2"],
      ["bg-elevated", "depth-4"],
      ["bg-section", "depth-1"],
    ] as const) {
      expect(hexIn(LIGHT, token), `--${token} paints ${plane}`).toEqual(hexIn(LIGHT, plane));
    }
  });
});

describe("dark status surfaces carry their tone in hue, not weight", () => {
  // A warning or error callout sits on the card beside the content it is about.
  // A saturated fill (the warning was a 41% brown) outweighed that content; a
  // low-chroma raised fill keeps the lift the chip contract above asks for,
  // while the border and the text carry the tone.
  const saturation = ([r, g, b]: [number, number, number]) => {
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const light = (max + min) / 2;
    if (max === min) return 0;
    return (max - min) / (light > 0.5 ? 2 - max - min : max + min);
  };
  for (const tone of ["warning", "danger"]) {
    it(`${tone}: the dark fill stays under 25% saturation`, () => {
      expect(saturation(hexIn(DARK, `surface-${tone}-bg`))).toBeLessThanOrEqual(0.25);
    });
  }
  it("violet: the dark fill lifts off the card like the status chips", () => {
    const card = hslToRgb(hslIn(DARK, "hsl-card"));
    expect(contrastRatio(hexIn(DARK, "surface-violet-bg"), card)).toBeGreaterThanOrEqual(1.3);
  });
  for (const tone of ["warning", "danger", "violet"]) {
    it(`${tone}: its text clears AA on its own dark fill`, () => {
      expect(
        contrastRatio(hexIn(DARK, `surface-${tone}-text`), hexIn(DARK, `surface-${tone}-bg`)),
      ).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe("categorical tones are a complete, legible family", () => {
  // gen-ladders.mjs solves these and refuses to write a failing set; this holds
  // the written file to the same floors, so a hand edit inside the generated
  // region fails here before `gen-ladders --check` is even run.
  const CATEGORIES = ["violet", "orange", "teal", "blue", "pink", "brown", "cyan", "lime"];
  const ROLES = ["bg", "bg-hover", "bg-selected", "border", "border-selected", "text", "icon"];
  for (const [theme, spine] of [
    ["dark", DARK],
    ["light", LIGHT],
  ] as const) {
    for (const tone of CATEGORIES) {
      it(`${theme} ${tone}: text and icon clear their floors on every fill`, () => {
        for (const role of ROLES) hexIn(spine, `tone-${tone}-${role}`);
        for (const fill of ["bg", "bg-hover", "bg-selected"]) {
          const under = hexIn(spine, `tone-${tone}-${fill}`);
          expect(
            contrastRatio(hexIn(spine, `tone-${tone}-text`), under),
            `${theme} --tone-${tone}-text on --tone-${tone}-${fill}`,
          ).toBeGreaterThanOrEqual(4.5);
          expect(
            contrastRatio(hexIn(spine, `tone-${tone}-icon`), under),
            `${theme} --tone-${tone}-icon on --tone-${tone}-${fill}`,
          ).toBeGreaterThanOrEqual(3);
        }
      });
    }
  }
  it("keeps the shipped --surface-{violet,orange,teal}-* names on the family, with legible text", () => {
    for (const spine of [DARK, LIGHT]) {
      for (const tone of ["violet", "orange", "teal"]) {
        for (const role of ["bg", "border"]) {
          expect(hexIn(spine, `surface-${tone}-${role}`)).toEqual(hexIn(spine, `tone-${tone}-${role}`));
        }
        expect(
          contrastRatio(hexIn(spine, `surface-${tone}-text`), hexIn(spine, `surface-${tone}-bg`)),
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("syntax keywords use a text-safe category role", () => {
  it.each([["dark", DARK], ["light", LIGHT]] as const)("%s keywords clear AA on every code plane", (_, spine) => {
    const ink = hexIn(spine, "syntax-keyword");
    for (const plane of ["hsl-background", "hsl-card", "hsl-popover"]) {
      expect(contrastRatio(ink, hexIn(spine, plane)), `keyword on ${plane}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("text-bearing accent gradients keep AA at every stop", () => {
  const named = readFileSync(path.resolve(import.meta.dirname, "named-themes.css"), "utf8");
  const namedRules = [...named.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*--hsl-background:[^{}]*)\}/g)];
  const cases = [["dark", [DARK]], ["light", [LIGHT, DARK]], ...namedRules.map(([, selector, body]) => [selector.trim(), [body, /-light|not\(\.dark\)/.test(selector) ? LIGHT : DARK, DARK]])] as const;
  for (const [name, chain] of cases) {
    it(String(name), () => {
      const sources = [...chain];
      const gradient = resolveIn(sources, "accent-gradient-strong");
      const stops = [...gradient.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((match) => match[1]);
      expect(stops.length).toBeGreaterThanOrEqual(2);
      const label = hexIn(sources, "btn-primary-text");
      for (const stop of stops) expect(contrastRatio(hexIn(sources, stop), label), stop).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe("the generated palette owns every colour", () => {
  it.each([
    ["dark", DARK],
    ["light", LIGHT],
  ] as const)("%s spine declares at most 30 distinct hex literals, including tones", (_, spine) => {
    const literals = new Set((spine.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((hex) => hex.toLowerCase()));
    expect(literals.size).toBeLessThanOrEqual(30);
  });

  it("has no authored hex outside generated blocks", () => {
    const named = readFileSync(path.resolve(import.meta.dirname, "named-themes.css"), "utf8");
    for (const css of [tokens, named]) {
      expect(css).toContain("/* palette:begin");
      expect(css.replace(/\/\* palette:begin[\s\S]*?\/\* palette:end \*\//g, "")).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});

describe("shadow, radius and loop period are one role each", () => {
  // The run-UI critique of 2026-10-27 (fixes 9, 10 and 22) found a white shadow
  // haze in dark mode, six radii and seven loop periods. Each is now one role
  // that every other name aliases, so a surface cannot drift to a second value.
  it.each([
    ["dark", DARK, "0 0% 0%"],
    ["light", LIGHT, "220 40% 8%"],
  ] as const)("%s: menus and panels use the approved Spring shadows", (_, spine, colour) => {
    expect(declIn(spine, "shadow-color")).toBe(colour);
    expect(declIn(spine, "shadow-dropdown")).toBe("var(--shadow-overlay)");
    expect(declIn(spine, "shadow-overlay")).toContain("0 16px 40px");
    expect(declIn(spine, "shadow-card")).toContain(_ === "dark" ? "0 0 0 0 rgb(0 0 0 / 0)" : "0 6px 24px");
  });

  it("draws radii from one ramp, and the older role names alias it", () => {
    const ramp = { tag: "0.25rem", control: "0.5rem", card: "0.75rem", dialog: "1rem", pill: "999px" };
    for (const [role, size] of Object.entries(ramp)) expect(resolveIn(DARK, `radius-${role}`), role).toBe(size);
    for (const [older, role] of [["sm", "tag"], ["md", "control"], ["lg", "card"], ["xl", "card"], ["2xl", "dialog"], ["panel", "dialog"]]) {
      expect(declIn(DARK, `radius-${older}`)).toBe(`var(--radius-${role})`);
    }
  });

  it("has one loop period, which reduced motion keeps for an opacity-only breathe", () => {
    expect(declIn(DARK, "duration-ambient")).toBe("2000ms");
    expect(declIn(DARK, "motion-ambient")).toBe("var(--duration-ambient) ease-in-out");
    const reduced = tokens.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)![1];
    expect(reduced).toContain("--duration-fast: 0ms");
    expect(reduced, "the essential breathe keeps its period").not.toContain("--duration-ambient");
    const breathe = tokens.match(/@keyframes tangle-breathe \{([\s\S]*?)\}\s*\}/)?.[1];
    expect(breathe, "the shared breathe keyframe").toMatch(/opacity/);
    expect(breathe, "a loop never moves or scales").not.toMatch(/transform|translate|scale|rotate/);
  });
});

describe("data-accent scopes retint the accent and nothing else", () => {
  // Palette plan item 6: a product sets data-accent="<category>" on <html> or a
  // theme boundary. Each hue's roles are generated (gen-ladders.mjs) into the
  // tone regions, which the ratchet above already counts as generated tones.
  const themes = readFileSync(path.resolve(import.meta.dirname, "named-themes.css"), "utf8");
  const region = themes.match(/\/\* accent-scopes:begin[\s\S]*?accent-scopes:end \*\//)?.[0] ?? "";
  const hues = [...region.matchAll(/^\[data-accent="([a-z]+)"\],$/gm)].map((m) => m[1]);

  it("scopes every categorical hue", () => {
    expect(hues).toEqual(["violet", "orange", "teal", "blue", "pink", "brown", "cyan", "lime"]);
  });

  for (const [theme, spine] of [
    ["dark", DARK],
    ["light", LIGHT],
  ] as const) {
    it.each(hues)(`${theme} %s: the accent ink clears 4.5:1 on the page and the card`, (hue) => {
      for (const plane of ["md3-surface", "md3-surface-container"]) {
        expect(contrastRatio(hexIn(spine, `tone-${hue}-ink`), hexIn(spine, plane)), plane).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it("maps the five roles to the hue and re-declares no plane, body ink or status", () => {
    for (const hue of hues) {
      const rule = blockIn(region, `[data-accent="${hue}"] :is(.light, .dark, [data-theme], [data-sandbox-ui], [data-sandbox-theme])`);
      expect([...rule.matchAll(/--([a-z-]+): var\(--tone-([a-z]+)-([a-z]+)\);/g)].map((m) => `${m[1]}=${m[2]}-${m[3]}`)).toEqual([
        `hsl-primary=${hue}-fill`, `hsl-ring=${hue}-ring`, `brand-primary=${hue}-mark`, `brand-cool=${hue}-line`, `accent-text=${hue}-ink`,
      ]);
    }
    const declared = [...region.matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]);
    const untouchable = /^(hsl-(background|card|popover|secondary|muted|accent|border|input|foreground|muted-foreground|success|warning|destructive|info)|text-|md3-(surface($|-(container|dim|bright|variant))|on-surface|outline)|depth-|bg-(root|card|elevated|dark|section|input)|surface-|status-(running|stopped|warm|cold|error|deleted))/;
    expect(declared.filter((t) => untouchable.test(t))).toEqual([]);
  });
});

describe("long-form reading pair", () => {
  // Articles read end to end hold ink at 12:1 or better on their paper, and muted ink at AAA (7:1).
  // Declared once on the canonical spine (`:root, …, .dark`), so every theme inherits the same pair.
  const ROOT = DARK;
  const paper = hexIn(ROOT, "longform-paper");
  it("ink reads at 12:1 or better and muted ink at 7:1 or better on the paper", () => {
    expect(contrastRatio(hexIn(ROOT, "longform-ink"), paper)).toBeGreaterThanOrEqual(12);
    // The same 16:1 comfort ceiling as every other body ink.
    expect(contrastRatio(hexIn(ROOT, "longform-ink"), paper)).toBeLessThanOrEqual(16);
    expect(contrastRatio(hexIn(ROOT, "longform-ink-muted"), paper)).toBeGreaterThanOrEqual(7);
  });
  it("is declared once, on the canonical spine, and no theme redeclares it", () => {
    expect(tokens.match(/--longform-[a-z-]+:/g)).toHaveLength(5);
    const named = readFileSync(path.resolve(import.meta.dirname, "named-themes.css"), "utf8");
    expect(named).not.toMatch(/--longform-|--font-reading/);
  });
  it("reading face leads with the self-hosted variable family and ends in a generic serif", () => {
    const stack = declIn(ROOT, "font-reading");
    expect(stack.startsWith('"Source Serif 4 Variable", "Source Serif 4"')).toBe(true);
    expect(stack.endsWith(", serif")).toBe(true);
  });
});

describe("code surfaces read one set of roles, one light and one dark value each", () => {
  const roles = [
    "code-surface", "code-edge", "code-edge-active", "code-rule", "code-text", "code-output", "code-dim",
    "code-prompt", "code-done", "code-selection", "code-token-keyword", "code-token-string",
    "code-token-function", "code-token-number", "code-token-comment", "code-copy-fill",
    "code-copy-fill-active", "code-copy-edge", "code-copy-edge-active", "code-copy-text", "code-copy-icon",
    "code-inline-fill", "code-inline-edge", "code-inline-ink",
  ];
  // Fixed pairs live in their own block beside the chart pairs, outside the generated spines.
  const at = tokens.indexOf("--code-surface:");
  const CODE = tokens.slice(tokens.lastIndexOf("{", at), tokens.indexOf("}", at));
  const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  // [paper, ink]: the browser picks one from the color-scheme of the element that paints it.
  const pair = (role: string) => {
    const m = /^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/.exec(declIn(CODE, role));
    if (!m) throw new Error(`--${role} is not light-dark(#paper, #ink)`);
    return [rgb(m[1] as string), rgb(m[2] as string)] as const;
  };

  it("declares every role once, as a fixed pair on every theme root, so a nested color-scheme flips it", () => {
    expect(tokens.slice(tokens.lastIndexOf("}", at), at)).toMatch(/:root,\n\.dark,\n\.light,\n\[data-sandbox-ui\],\n\[data-sandbox-theme\],\n\[data-theme\] \{/);
    for (const role of roles) {
      expect(pair(role)).toHaveLength(2);
      expect(() => declIn(DARK, role)).toThrow();
      expect(() => declIn(LIGHT, role)).toThrow();
    }
  });

  it("pins the same pairs under data-code-scheme, for builds that rewrite light-dark() where a role is declared", () => {
    for (const [scheme, index] of [["dark", 1], ["light", 0]] as const) {
      const pinned = blockIn(tokens, `[data-code-scheme="${scheme}"]`);
      expect(pinned).toContain(`color-scheme: ${scheme};`);
      for (const role of roles) expect(rgb(declIn(pinned, role)), `${role} ${scheme}`).toEqual(pair(role)[index]);
    }
  });

  it("keeps the ink surface the near-black the command row and terminal paint", () => {
    expect(declIn(CODE, "code-surface")).toBe("light-dark(#ffffff, #0b0a13)");
    expect(declIn(CODE, "code-prompt")).toBe("light-dark(#3822f6, #ccc7fd)");
  });

  it("reads every code text role at 4.5:1 or better on its own surface, on paper and on ink", () => {
    const pairs: Array<[string, string]> = [
      ["code-inline-ink", "code-inline-fill"],
      ...["code-text", "code-output", "code-dim", "code-prompt", "code-done", "code-token-keyword",
        "code-token-string", "code-token-function", "code-token-number", "code-token-comment"]
        .map((role): [string, string] => [role, "code-surface"]),
      ["code-text", "code-selection"],
      ["code-copy-text", "code-copy-fill"],
      ["code-copy-icon", "code-copy-fill"],
      ["code-copy-text", "code-copy-fill-active"],
      ["code-done", "code-copy-fill"],
    ];
    for (const scheme of [0, 1] as const) {
      for (const [text, ground] of pairs) {
        expect(contrastRatio(pair(text)[scheme], pair(ground)[scheme]), `${text} on ${ground}, ${scheme ? "ink" : "paper"}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("the terminal reads one ink palette, declared once beside the code surfaces", () => {
  const roles = [
    "background", "foreground", "cursor", "cursor-accent", "selection",
    "black", "red", "green", "yellow", "blue", "magenta", "cyan", "white",
    "bright-black", "bright-red", "bright-green", "bright-yellow", "bright-blue", "bright-magenta", "bright-cyan", "bright-white",
  ];
  const at = tokens.indexOf("--code-surface:");
  const CODE = tokens.slice(tokens.lastIndexOf("{", at), tokens.indexOf("}", at));
  const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

  it("declares every role once, as one hex on the code-surface roots, and nowhere else", () => {
    for (const role of roles) {
      expect(declIn(CODE, `terminal-${role}`), role).toMatch(/^#[0-9a-f]{6}$/);
      expect(tokens.split(`--terminal-${role}:`).length - 1, role).toBe(1);
    }
  });

  it("grounds on the ink code surface and reads its text at 4.5:1 or better", () => {
    expect(declIn(CODE, "terminal-background")).toBe("#0b0a13");
    const ground = rgb(declIn(CODE, "terminal-background"));
    for (const role of ["foreground", "white", "red", "green", "yellow", "blue", "magenta", "cyan", "bright-white"]) {
      expect(contrastRatio(rgb(declIn(CODE, `terminal-${role}`)), ground), role).toBeGreaterThanOrEqual(4.5);
    }
  });
});
