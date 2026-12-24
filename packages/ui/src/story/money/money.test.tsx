import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { CapBill, capAnchors, chargeRows, machineGroups, PaintingStage, PriceDay, priceDayRows, paintings } from "./index"
import { hourly } from "./price-day"

const setReducedMotion = () => {
  window.matchMedia = ((query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

describe("priceDayRows", () => {
  const rows = [
    { name: "Vercel Sandbox", hourlyUsd: 0.3408 },
    { name: "Upstash Box", hourlyUsd: 0.0111 },
    { name: "Tangle", hourlyUsd: 0.050563, ours: true },
    { name: "E2B", hourlyUsd: 0.1656 },
  ]
  it("puts ours first, sorts the rest by price, and keeps every row it is given", () => {
    expect(priceDayRows(rows).map((row) => row.name)).toEqual(["Tangle", "Upstash Box", "E2B", "Vercel Sandbox"])
  })
  it("leaves off cheaper rows only when asked, and says so in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(priceDayRows(rows, { onlyPricier: true }).map((row) => row.name)).toEqual(["Tangle", "E2B", "Vercel Sandbox"])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Upstash Box"))
    warn.mockRestore()
  })
  it("keeps the cheapest rows up to max", () => {
    expect(priceDayRows(rows, { max: 1 }).map((row) => row.name)).toEqual(["Tangle", "Upstash Box"])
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
    expect(totals).toEqual(["$1.21", "$0.43", "$2.79"])
    expect(container.querySelector(".tg-pd-hero > b")?.textContent).toBe("$1.21")
    expect(container.textContent).not.toMatch(/Rate card|Dec|\d+:\d\d/)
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
      calls={[{ startMs: 0, endMs: 200, charged: true }, { startMs: 0, endMs: 50, charged: false }]} machines={[{ stopMs: 320, stoppedBy: "cap" }]} />)
    expect(container.querySelector(".tg-cb-total")?.textContent).toBe("$0.875000")
    expect(container.querySelector(".tg-cb-tail li[data-stop]")?.textContent).toBe("1 machine stopped at the cap")
    expect(container.querySelector(".tg-cb-past b")?.textContent).toBe("$0.000000")
    expect(container.querySelector(".tg-cb-count")?.textContent).toBe("1 charged · 1 refused")
    expect(container.querySelector(".tg-cb")?.hasAttribute("data-done")).toBe(true)
    expect(container.textContent).not.toMatch(/Production|Key cap|UTC/)
  })

  it("draws the plain bill in cents with no machine lanes, ledger or legend", () => {
    setReducedMotion()
    const { container } = render(<CapBill plain capUsd={1} charges={charges}
      calls={[{ startMs: 0, endMs: 200, charged: true }]} machines={[{ stopMs: 320, stoppedBy: "cap" }]} />)
    expect(container.querySelector(".tg-cb-total")?.textContent).toBe("$0.87")
    expect(container.querySelector(".tg-cb-past b")?.textContent).toBe("$0.00")
    expect(container.querySelector(".tg-cb-tail, .tg-cb-legend, .tg-cb-machines")).toBeNull()
  })

  it("draws live spend numbers in place of the replay", () => {
    const { container } = render(<CapBill capUsd={1} charges={[]} spend={{ spentUsd: 0.4, heldUsd: 0.05 }} />)
    expect(container.querySelector(".tg-cb-total")?.textContent).toBe("$0.400000")
    expect(container.textContent).toContain("Held for calls still running")
  })

  it("says a machine stopped at the cap only when the cap stopped it", () => {
    setReducedMotion()
    const { container } = render(<CapBill capUsd={1} charges={charges} machines={[{ stopMs: 320, stoppedBy: "cap" }, { stopMs: 320, stoppedBy: "done" }]} />)
    expect(container.querySelector(".tg-cb-tail li[data-stop]")?.textContent).toBe("2 machines stopped")
    expect(container.getAttribute("aria-label") ?? container.querySelector("figure")?.getAttribute("aria-label")).not.toContain("at the cap")
  })

  it("draws identical machines as one line with a count, and machines that differ as a line each", () => {
    const same = Array.from({ length: 10 }, () => ({ stopMs: 330_664, stoppedBy: "cap" as const }))
    expect(machineGroups(same).map((g) => g.count)).toEqual([10])
    expect(machineGroups([{ startMs: 0, stopMs: 10 }, { startMs: 5, stopMs: 10 }]).map((g) => g.count)).toEqual([1, 1])
    setReducedMotion()
    const { container } = render(<CapBill capUsd={1} charges={charges} machines={same} />)
    expect(container.querySelectorAll(".tg-cb-lane")).toHaveLength(1)
    expect(container.querySelector(".tg-cb-who em")?.textContent).toBe("×10")
  })

  it("shows each machine's own cost on its line", () => {
    setReducedMotion()
    const agent = { name: "Claude Code" }
    const { container } = render(<CapBill capUsd={1} machines={[
      { id: "a", startMs: 0, stopMs: 100, mark: agent }, { id: "b", startMs: 50, stopMs: 200, mark: agent },
    ]} charges={[{ atMs: 100, kind: "machine", usd: 0.25, machineId: "a", mark: agent }, { atMs: 200, kind: "machine", usd: 0.5, machineId: "b", mark: agent }]} />)
    const costs = [...container.querySelectorAll(".tg-cb-lane-head b")].map((el) => el.textContent)
    expect(costs).toEqual(["0s · $0.250000", "0s · $0.500000"])
  })

  it("labels each charge by its kind and merges back-to-back charges of one kind", () => {
    const agent = { name: "Claude Code on a very long task" }
    const rows = chargeRows([
      { atMs: 1, kind: "machine", usd: 0.25, mark: agent }, { atMs: 2, kind: "machine", usd: 0.25, mark: agent },
      { atMs: 3, kind: "model", usd: 0.5, mark: agent },
    ])
    expect(rows.map((r) => [r.kind, r.count, r.usd])).toEqual([["machine", 2, 0.5], ["model", 1, 0.5]])
    setReducedMotion()
    const { container } = render(<CapBill capUsd={1} charges={[
      { atMs: 1, kind: "machine", usd: 0.25, mark: agent }, { atMs: 3, kind: "model", usd: 0.5, mark: agent },
    ]} />)
    const labels = [...container.querySelectorAll(".tg-cb-tail li:not([data-empty]) > span:not(.tg-mark)")].map((el) => el.textContent)
    expect(labels).toEqual(["Model call", "Machine time"])
  })

  it("holds the money for calls still running against the cap during the replay", () => {
    const { container } = render(<CapBill capUsd={1} clockMs={50} charges={[{ atMs: 200, kind: "model", usd: 0.9 }]}
      calls={[{ startMs: 0, endMs: 200, charged: true, holdUsd: 0.9 }, { startMs: 10, endMs: 60, charged: false }]} />)
    const held = container.querySelector<HTMLElement>(".tg-cb-held")
    expect(held?.style.width).toBe("90%")
    expect(container.textContent).toContain("Refused: would pass the cap")
  })

  it("plays busy moments slowly and quiet ones fast", () => {
    const anchors = capAnchors([1000, 1100, 1200, 90_000], 100_000)
    const share = (from: number, to: number) => anchors.find(([, t]) => t === to)![0] - anchors.find(([, t]) => t === from)![0]
    expect(share(1000, 1200) / 200).toBeGreaterThan(share(1200, 90_000) / 88_800)
    expect(anchors.at(-1)).toEqual([1, 100_000])
  })
})

describe("PaintingStage", () => {
  it("renders the bill without requesting artwork by default", () => {
    const { container } = render(<PaintingStage><p>Bill</p></PaintingStage>)
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector("[data-painted]")).toBeNull()
    expect(screen.getByText("Bill")).toBeTruthy()
  })

  it("sets its child over a painting that assistive technology skips", () => {
    const { container } = render(<PaintingStage painting="company-switchyard" blur={6}><p>Bill</p></PaintingStage>)
    const img = container.querySelector("img")!
    expect(img.getAttribute("alt")).toBe("")
    expect(img.getAttribute("src")).toBe(paintings["company-switchyard"].src)
    expect((container.firstChild as HTMLElement).style.getPropertyValue("--tg-stage-blur")).toBe("6px")
    expect(container.querySelector("[data-color]")).toBeNull()
    expect(screen.getByText("Bill")).toBeTruthy()
  })

  it("keeps the painting's own colors only when asked", () => {
    const { container, rerender } = render(<PaintingStage color painting="company-switchyard"><p>Bill</p></PaintingStage>)
    expect(container.querySelector("[data-painted][data-color]")).toBeTruthy()
    rerender(<PaintingStage color><p>Bill</p></PaintingStage>)
    expect(container.querySelector("[data-color]")).toBeNull()
  })
})
