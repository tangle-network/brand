import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatComposer, ComposerControls } from "./composer";
import { resolveThinkingStop, ThinkingPicker, thinkingStopLabel } from "./thinking";

vi.mock("../hooks/use-phone", () => ({ usePhone: () => false }));

it("preserves app-defined effort and hides reasoning for a model without it", () => {
  const props = { modelLabel: "GPT-5.2", modelPicker: <button>Choose model</button> };
  const { rerender } = render(<ComposerControls {...props} settingsSummary={<b>Research team</b>}
    effortLabel="Legacy high" effortPicker={<button>Change effort</button>} />);
  fireEvent.click(screen.getByRole("button", { name: "Research team Legacy high" }));
  expect(screen.getByRole("button", { name: "Change effort" })).toBeVisible();
  expect(screen.queryByRole("slider")).toBeNull();
  rerender(<ComposerControls {...props} effortPicker={null} effortLabel="Legacy high" />);
  expect(screen.getByRole("button", { name: "model GPT-5.2" })).toHaveTextContent("GPT-5.2");
  expect(screen.getByRole("button", { name: "Choose model" })).toBeVisible();
  expect(screen.queryByText("Legacy high")).toBeNull();
  expect(screen.queryByRole("slider")).toBeNull();
});

it("makes a disabled composer's custom editor, attach menu and actions inert", () => {
  const props = { value: "", onValueChange: () => {}, onSend: () => {},
    editor: <div contentEditable>Draft</div>, attachMenu: <button>Attach</button>, actions: <button>Custom send</button> };
  const { container, rerender } = render(<ChatComposer {...props} disabled />);
  for (const name of ["tc-editor", "tc-attach", "tc-toolbar"])
    expect(container.querySelector(`.${name}`)).toHaveAttribute("inert");
  rerender(<ChatComposer {...props} />);
  for (const name of ["tc-editor", "tc-attach", "tc-toolbar"])
    expect(container.querySelector(`.${name}`)).not.toHaveAttribute("inert");
});

describe("thinking levels", () => {
  it.each([
    ["ultracode", ["none", "medium", "high"], "high"],
    ["low", ["medium", "high"], "medium"],
    ["high", ["low", "ultracode"], "low"],
    ["max", ["low", "ultracode"], "ultracode"],
    ["bespoke", ["bespoke", "low"], "bespoke"],
    ["unknown", ["low", "bespoke"], "low"],
    ["high", [], undefined],
  ] as const)("resolves %s against %j", (wish, stops, expected) => {
    expect(resolveThinkingStop(wish, stops)).toBe(expected);
  });
  it("ranks a host's own ids by the host's order", () => {
    expect(resolveThinkingStop("deep-review", ["low", "review"], ["low", "review", "deep-review"])).toBe("review");
    expect(thinkingStopLabel("deep-review")).toBe("Deep review");
  });
});

it("keeps the wish across agents and reports the level that runs", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  const onChange = vi.fn();
  const picker = (harness: "claude-code" | "codex" | "cli-base", value: string) =>
    <ThinkingPicker modelLabel="Any model" harness={harness} value={value} onChange={onChange}
      model={harness === "codex" ? { id: "openai/gpt-5.2" } : undefined} />;
  const { rerender } = render(picker("claude-code", "ultracode"));
  expect(onChange).not.toHaveBeenCalled();
  rerender(picker("codex", "ultracode"));
  expect(onChange).toHaveBeenLastCalledWith("xhigh");
  rerender(picker("codex", "xhigh"));
  expect(screen.getByRole("status")).toHaveTextContent("Max is not available on Any model. Using Extra high.");
  rerender(picker("cli-base", "xhigh"));
  expect(onChange).toHaveBeenLastCalledWith(undefined);
  expect(screen.getByRole("status")).toHaveTextContent("This agent sets its own thinking.");
  rerender(picker("claude-code", "xhigh"));
  expect(onChange).toHaveBeenLastCalledWith("ultracode");
  rerender(picker("claude-code", "ultracode"));
  // A level the host loads later is the person's saved choice.
  rerender(picker("claude-code", "low"));
  expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "Low");
});
