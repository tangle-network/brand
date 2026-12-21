import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatComposer, ComposerControls, resolveThinkingStop, shortModelName, thinkingStopLabel } from "./composer";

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

describe("resolveThinkingStop", () => {
  it.each([
    ["medium", ["off", "medium", "high"], "medium"],
    ["ultracode", ["off", "medium", "high"], "high"],
    ["low", ["medium", "high"], "medium"],
    ["persistent", ["high", "max"], "max"],
    ["ultra", ["low", "persistent", "ultra"], "ultra"],
    ["bespoke", ["bespoke", "low"], "bespoke"],
    ["unknown", ["low", "bespoke"], "low"],
    ["high", [], undefined],
  ] as const)("resolves %s against %j", (wish, stops, expected) => {
    expect(resolveThinkingStop(wish, stops)).toBe(expected);
  });
  it("uses the host's shared order for new stops", () => {
    expect(resolveThinkingStop("deep-review", ["low", "review"], ["low", "review", "deep-review"])).toBe("review");
    expect(thinkingStopLabel("deep-review")).toBe("Deep review");
  });
});

describe("shortModelName", () => {
  it.each([
    ["Claude Fable 5.2", "anthropic", "Fable 5.2"],
    ["Claude Sonnet 4.5", undefined, "Sonnet 4.5"],
    ["GPT-5.2", "openai", "GPT-5.2"],
    ["GPT-4.1 mini", "openai", "GPT-4.1 mini"],
    ["Gemini 3 Pro", "google", "Gemini 3 Pro"],
    ["Kimi K3", "moonshot", "Kimi K3"],
    ["DeepSeek V4", "deepseek", "DeepSeek V4"],
    ["Google Gemini Flash", "google", "Gemini Flash"],
  ] as const)("shortens %s to a whole name", (label, maker, expected) => {
    expect(shortModelName(label, maker)).toBe(expected);
  });
});
