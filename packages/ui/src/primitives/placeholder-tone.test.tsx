import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { Input, Textarea } from "./input"
import { Select, SelectTrigger, SelectValue } from "./select"

/**
 * An empty field's example text must not read as an entered value.
 *
 * Brand chooses a legible ink for the surface. Older sheets still use the
 * dim tier on their opaque wells. The pricing browser test measures contrast
 * on the composited field in both colour schemes.
 */
const PLACEHOLDER_TIER = "var(--field-placeholder,var(--text-dim))"

function placeholderColours(el: HTMLElement): string[] {
  return el.className
    .split(/\s+/)
    .filter((cls) => /^(?:placeholder|data-\[placeholder\]):text-/.test(cls))
}

function expectQuietPlaceholder(el: HTMLElement, what: string) {
  const colours = placeholderColours(el)
  expect(colours, `${what} must declare a placeholder colour`).not.toEqual([])
  for (const cls of colours) {
    expect(cls, `${what} placeholder must use ${PLACEHOLDER_TIER}`).toContain(
      PLACEHOLDER_TIER,
    )
    expect(cls, `${what} placeholder must not be faded with alpha`).not.toMatch(/\/\d{1,3}$/)
  }
}

describe("placeholder text uses Brand's field ink", () => {
  it("Input", () => {
    render(<Input aria-label="PTIN" placeholder="P01234567" />)
    expectQuietPlaceholder(screen.getByLabelText("PTIN"), "Input")
  })

  it("Textarea", () => {
    render(<Textarea aria-label="Notes" placeholder="Details" />)
    expectQuietPlaceholder(screen.getByLabelText("Notes"), "Textarea")
  })

  it("SelectTrigger", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Filing status">
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
      </Select>,
    )
    expectQuietPlaceholder(screen.getByLabelText("Filing status"), "SelectTrigger")
  })
})
