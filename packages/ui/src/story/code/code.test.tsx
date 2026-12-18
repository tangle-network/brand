import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AgentProductsGrid, CodeRunPanel, type CodeRunAgent, type ProductRun } from "./index"
import { changedLines, tokenize } from "./highlight"

vi.mock("../../marketing/terminal-replay", () => ({ TerminalReplay: ({ src, positionMs }: { src: string; positionMs?: number }) => <div data-testid="replay" data-src={src} data-position={positionMs} /> }))

const logo = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>"
const program = (name: string, extra = "") => `import { Sandbox } from "@tangle-network/sandbox";\nconst box = await new Sandbox().create({ backend: { type: "${name}" } });${extra}\nawait box.delete();`
const agents: CodeRunAgent[] = [
  { agent: { id: "claude-code", name: "Claude Code", logo }, programs: {
    typescript: { source: program("claude-code"), terminal: { kind: "cast", src: "/claude.cast" }, durationMs: 10_000, watch: { url: "https://sandbox.tangle.tools/dashboard/sandbox/sandbox-1?interactive=watch-1" } },
    python: { source: "from tangle_sandbox import Sandbox\nbox = Sandbox().create()\nbox.delete()", terminal: { kind: "cast", src: "/claude-py.cast" }, durationMs: 10_000 } } },
  { agent: { id: "opencode", name: "OpenCode", logo }, programs: {
    typescript: { source: program("opencode"), terminal: { kind: "cast", src: "/opencode.cast" }, durationMs: 10_000 } } },
]

describe("CodeRunPanel", () => {
  it("swaps the program and its recording when another agent is picked, and marks the lines that differ", () => {
    render(<CodeRunPanel agents={agents} />)
    expect(screen.getByTestId("replay").dataset.src).toBe("/claude.cast")
    fireEvent.click(screen.getByRole("radio", { name: /OpenCode/ }))
    expect(screen.getByTestId("replay").dataset.src).toBe("/opencode.cast")
    const changed = document.querySelectorAll(".sc-line[data-changed]")
    expect(changed).toHaveLength(1)
    expect(changed[0].textContent).toContain('"opencode"')
  })

  it("draws the watch row only for a program that printed a link", () => {
    render(<CodeRunPanel agents={agents} />)
    expect(screen.getByText(/interactive=watch-1/)).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Python" }))
    expect(screen.getByTestId("replay").dataset.src).toBe("/claude-py.cast")
    expect(screen.queryByText(/interactive=watch-1/)).toBeNull()
  })

  it("offers only the languages a program exists for", () => {
    render(<CodeRunPanel agents={[agents[1]]} />)
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["TypeScript"])
    expect(screen.queryByRole("radiogroup")).toBeNull()
  })

  it("follows a shared clock and lights the step the recording has reached", () => {
    const steps = [{ lines: [1, 1] as [number, number], atMs: 0 }, { lines: [3, 3] as [number, number], atMs: 5000 }]
    const withSteps = [{ ...agents[0], programs: { typescript: { ...agents[0].programs.typescript!, steps } } }]
    const { rerender } = render(<CodeRunPanel agents={withSteps} clockMs={1000} />)
    expect(document.querySelector(".sc-line[data-lit]")?.textContent).toContain("import")
    rerender(<CodeRunPanel agents={withSteps} clockMs={6000} />)
    expect(document.querySelector(".sc-line[data-lit]")?.textContent).toContain("box.delete")
    expect(screen.getByTestId("replay").dataset.position).toBe("6000")
  })
})

describe("AgentProductsGrid", () => {
  const runs: ProductRun[] = [
    { id: "a", agent: { id: "claude-code", name: "Claude Code", logo }, startMs: 0, endMs: 4000, outcome: "done",
      lines: [{ atMs: 1000, text: "Writing site/index.html" }], result: { html: "<h1>Midnight Broth</h1>", title: "Version A" }, bill: { machineUsd: 0.000492, modelNote: "on the Claude plan" } },
    { id: "b", agent: { id: "opencode", name: "OpenCode", logo }, startMs: 0, endMs: 2000, outcome: "failed", lines: [], error: "The provider refused the model name" },
  ]
  it("shows the agent's latest words while it works, then what it made, with a burst", () => {
    const { rerender } = render(<AgentProductsGrid prompt="Build a site" runs={runs} clockMs={1500} />)
    expect(screen.getByText("Writing site/index.html")).toBeTruthy()
    expect(screen.getByText("Build a site")).toBeTruthy()
    rerender(<AgentProductsGrid prompt="Build a site" runs={runs} clockMs={4500} />)
    expect(screen.getByTitle("Version A")).toBeTruthy()
    expect(document.querySelector(".sc-burst")).toBeTruthy()
    expect(screen.getByText("$0.000492")).toBeTruthy()
    expect(screen.getByText("The provider refused the model name")).toBeTruthy()
    expect(document.querySelector(".sc-ask-count")?.textContent).toBe("1 of 2 finished")
  })
  it("never bursts when celebrations are off", () => {
    render(<AgentProductsGrid runs={runs} clockMs={4500} celebrate={false} />)
    expect(document.querySelector(".sc-burst")).toBeNull()
  })
  it("runs its frame with no scripts", () => {
    render(<AgentProductsGrid runs={runs} clockMs={4500} />)
    expect(screen.getByTitle("Version A").getAttribute("sandbox")).toBe("")
  })
})

describe("highlight", () => {
  it("finds the changed lines in order", () => {
    expect(changedLines("a\nb\nc", "a\nx\nc")).toEqual([2])
  })
  it("colours keywords, strings and comments", () => {
    const kinds = tokenize('const x = "y"; // note', "typescript").map((token) => token.kind)
    expect(kinds).toContain("keyword"); expect(kinds).toContain("string"); expect(kinds).toContain("comment")
    expect(tokenize("print('hi')  # note", "python").map((token) => token.kind)).toContain("comment")
  })
})
