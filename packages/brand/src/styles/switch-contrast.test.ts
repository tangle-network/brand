import { describe, expect, it } from "vitest";
import { contrastRatio } from "./css-test-utils";
import { type Rgb, resolve, scopes, themes } from "./theme-scopes";

const mix = (over: Rgb, under: Rgb, share: number) => over.map((c, i) => c * share + under[i]! * (1 - share)) as Rgb;

/**
 * The token pairs @tangle-network/ui's Switch is drawn with.
 *
 * A switch is non-text content, so WCAG 1.4.11 asks 3:1 for the parts that show
 * its state: the thumb against the track, and the track or the thumb against
 * the surface. On is an accent-text track carrying a card-coloured thumb, so the
 * thumb-on-track pair is the same pair as track-on-card, inverted. The primary
 * fill cannot do this job: it is tuned to carry white text and measures about
 * 2.4:1 on the dark card and canvas. Off is a grey track carrying a light thumb:
 * on light a card thumb on muted ink at 78% over the card, on dark a thumb a
 * quarter of the way from muted ink to the ink, on ink at 20% over the surface.
 *
 * These are text tokens, held to 4.5:1 elsewhere for SOME themes; this suite
 * asserts the 3:1 the Switch depends on in EVERY scope a consumer can select.
 */
describe("the Switch's token pairs clear 3:1 in every theme scope", () => {
  it("covers every named theme", () => {
    const rules = themes.replace(/\/\*[\s\S]*?\*\//g, "");
    const declared = new Set([...rules.matchAll(/\[data-theme="([a-z-]+)"\]/g)].map((m) => m[1]));
    // Hospitality and website take their mode from .dark, so one name covers two scopes.
    const covered = new Set(scopes.map((s) => s.name.replace(/ (light|dark)$/, "")));
    for (const name of declared) {
      expect(covered.has(name), `[data-theme="${name}"] needs a scope here`).toBe(true);
    }
  });

  for (const { name, sources } of scopes) {
    it(name, () => {
      const card = resolve(sources, "hsl-card");
      const canvas = resolve(sources, "hsl-background");
      const accentText = resolve(sources, "accent-text");
      const mutedFg = resolve(sources, "hsl-muted-foreground");
      const ink = resolve(sources, "hsl-foreground");

      // On: the accent-text track against the surface, and the card thumb on it.
      expect(contrastRatio(accentText, card), "on track on card / card thumb on track").toBeGreaterThanOrEqual(3);
      expect(contrastRatio(accentText, canvas), "on track on canvas").toBeGreaterThanOrEqual(3);
      // Off: the thumb on its track, then what stands off the surface: the track on light, the thumb on dark.
      const dark = contrastRatio(ink, [0, 0, 0]) > contrastRatio(ink, [255, 255, 255]);
      for (const plane of ["hsl-card", "hsl-background", "hsl-secondary"]) {
        const surface = resolve(sources, plane);
        const track = dark ? mix(ink, surface, 0.2) : mix(mutedFg, card, 0.78);
        const thumb = dark ? mix(ink, mutedFg, 0.25) : card;
        expect(contrastRatio(thumb, track), `off thumb on track, on ${plane}`).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(dark ? thumb : track, surface), `off ${dark ? "thumb" : "track"} on ${plane}`).toBeGreaterThanOrEqual(3);
      }
    });
  }
});
