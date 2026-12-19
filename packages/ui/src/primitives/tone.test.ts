import { describe, expect, it } from "vitest"
import { CATEGORY_TONES, toneFor, type CategoryTone } from "./tone"

const KEYS = ["florida-judges", "statistician", "clerk-records-scout", "match-auditor", "model-auditor", "claims-auditor", "a", "b", "c", "d", ""]

describe("toneFor", () => {
  it("is stable for a key and spreads over every tone by default", () => {
    for (const key of KEYS) expect(toneFor(key)).toBe(toneFor(key))
    const seen = new Set(Array.from({ length: 200 }, (_, i) => toneFor(`key-${i}`)))
    expect(seen.size).toBe(CATEGORY_TONES.length)
  })

  it("keeps the tones it gave before palettes existed", () => {
    expect(toneFor("florida-judges")).toBe(toneFor("florida-judges", CATEGORY_TONES))
  })

  it("stays inside the palette it is given", () => {
    const palette: CategoryTone[] = ["violet", "pink", "cyan"]
    const seen = new Set<CategoryTone>()
    for (let i = 0; i < 200; i++) {
      const tone = toneFor(`key-${i}`, palette)
      expect(palette).toContain(tone)
      seen.add(tone)
    }
    expect(seen.size).toBe(palette.length)
  })

  it("is stable per palette", () => {
    const palette: CategoryTone[] = ["violet", "pink", "cyan"]
    for (const key of KEYS) expect(toneFor(key, palette)).toBe(toneFor(key, [...palette]))
  })

  it("gives a one-tone palette that tone, and an empty palette every tone", () => {
    expect(toneFor("anything", ["brown"])).toBe("brown")
    for (const key of KEYS) expect(toneFor(key, [])).toBe(toneFor(key))
  })
})
