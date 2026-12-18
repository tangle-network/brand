import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { CapBill, capAnchors, PaintingStage, PriceDay, priceDayRows, paintings } from "./index"
import { hourly } from "./price-day"

const setReducedMotion = () => {
  window.matchMedia = ((query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

describe("priceDayRows", () => {
  it("puts ours first, sorts the rest by price, and leaves off anyone cheaper than our cheapest row", () => {
    const rows = priceDayRows([
      { name: "Vercel Sandbox", hourlyUsd: 0.3408 },
      { name: "Upstash Box", hourlyUsd: 0.0111 },
      { name: "Tangle", hourlyUsd: 0.050563, ours: true },
      { name: "E2B", hourlyUsd: 0.1656 },
    ])
    expect(rows.map((row) => row.name)).toEqual(["Tangle", "E2B", "Vercel Sandbox"])
  })
})

describe("PriceDay", () => {
  it("shows each day total rounded down, with no header, date or clock", () => {
    setReducedMotion()
    const { container } = render(<PriceDay machine={{ cpu: 2, memoryGb: 4 }} rows={[
      { name: "Tangle", hourlyUsd: 0.050563, ours: true },
      { name: "Novita", hourlyUsd: 0.11664 },
      { name: "Boat", hourlyUsd: 0.018 },
    ]} />)
    const totals = [...container.querySelectorAll(".tg-pd-total")].map((el) => el.textContent)
    expect(totals).toEqual(["$1.21", "$2.79"])
    expect(container.textContent).toContain("Same CPU and memory. One day.")
    expect(container.textContent).not.toMatch(/Rate card|Dec|\d+:\d\d/)
    expect(container.textContent).not.toContain("Boat")
    expect(screen.getByRole("figure").getAttribute("tabindex")).toBe("0")
  })

  it("writes hourly prices to four places at most, rounded down", () => {
    expect(hourly(0.050563)).toBe("$0.0505")
    expect(hourly(0.1)).toBe("$0.10")
    expect(hourly(0.238032)).toBe("$0.238")
  })
})

describe("CapBill", () => {
  const charges = [
    { atMs: 100, kind: "machine" as const, usd: 0.25 },
    { atMs: 200, kind: "model" as const, usd: 0.5 },
    { atMs: 300, kind: "model" as const, usd: 0.125 },
  ]
  it("shows the finished bill under reduced motion: the total, the refusals and nothing charged past the cap", () => {
    setReducedMotion()
    const { container } = render(<CapBill capUsd={1} charges={charges}
      calls={[{ startMs: 0, endMs: 200, charged: true }, { startMs: 0, endMs: 50, charged: false }]} machines={[{ stopMs: 320 }]} />)
    expect(container.querySelector(".tg-cb-total")?.textContent).toBe("$0.875000")
    expect(container.querySelector(".tg-cb-past b")?.textContent).toBe("$0.000000")
    expect(container.querySelector(".tg-cb-count")?.textContent).toBe("1 charged · 1 refused")
    expect(container.querySelector(".tg-cb")?.hasAttribute("data-done")).toBe(true)
    expect(container.textContent).not.toMatch(/Production|Key cap|UTC/)
  })

  it("draws live spend numbers in place of the replay", () => {
    const { container } = render(<CapBill capUsd={1} charges={[]} spend={{ spentUsd: 0.4, heldUsd: 0.05 }} />)
    expect(container.querySelector(".tg-cb-total")?.textContent).toBe("$0.400000")
    expect(container.textContent).toContain("Held for calls in flight")
  })

  it("plays busy moments slowly and quiet ones fast", () => {
    const anchors = capAnchors([1000, 1100, 1200, 90_000], 100_000)
    const share = (from: number, to: number) => anchors.find(([, t]) => t === to)![0] - anchors.find(([, t]) => t === from)![0]
    expect(share(1000, 1200) / 200).toBeGreaterThan(share(1200, 90_000) / 88_800)
    expect(anchors.at(-1)).toEqual([1, 100_000])
  })
})

describe("PaintingStage", () => {
  it("sets its child over a painting that assistive technology skips", () => {
    const { container } = render(<PaintingStage painting="company-switchyard" blur={6}><p>Bill</p></PaintingStage>)
    const img = container.querySelector("img")!
    expect(img.getAttribute("alt")).toBe("")
    expect(img.getAttribute("src")).toBe(paintings["company-switchyard"].src)
    expect((container.firstChild as HTMLElement).style.getPropertyValue("--tg-stage-blur")).toBe("6px")
    expect(screen.getByText("Bill")).toBeTruthy()
  })
})
