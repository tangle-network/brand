import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { CodeField, normalizeCode } from "./code-field"

function cells(container: HTMLElement) {
  return [...container.querySelectorAll("[data-code-cell]")].map(cell => cell.textContent).join("")
}

describe("CodeField", () => {
  it("normalizes typed and pasted codes to the alphabet", () => {
    expect(normalizeCode("wdjb mjht")).toBe("WDJBMJHT")
    expect(normalizeCode("WDJB-MJHT")).toBe("WDJBMJHT")
    expect(normalizeCode("wdjbmjht")).toBe("WDJBMJHT")
    // 0, 1, I and O are not in the alphabet and are dropped.
    expect(normalizeCode("o0i1-abcd-efgh-jk")).toBe("ABCDEFGH")
  })

  it("fills all eight cells from one paste and completes once", () => {
    const complete = vi.fn()
    const { container } = render(<CodeField aria-label="Code from your agent" onComplete={complete} />)
    const input = screen.getByLabelText("Code from your agent")
    expect(input.getAttribute("autocomplete")).toBe("one-time-code")
    expect(input.getAttribute("maxlength")).toBe("9")
    fireEvent.change(input, { target: { value: "wdjb mjht" } })
    expect(cells(container)).toBe("WDJBMJHT")
    expect(complete).toHaveBeenCalledWith("WDJBMJHT")
    fireEvent.change(input, { target: { value: "WDJB-MJHT" } })
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it("works controlled and marks the busy state", () => {
    function Controlled() {
      const [value, setValue] = useState("ab")
      return <CodeField aria-label="Code" value={value} onChange={setValue} busy />
    }
    const { container } = render(<Controlled />)
    expect(cells(container)).toBe("AB")
    expect(container.querySelector("[data-busy]")).not.toBeNull()
    expect(screen.getByLabelText("Code").getAttribute("aria-busy")).toBe("true")
  })
})
