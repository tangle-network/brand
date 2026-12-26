import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ChatComposer, ComposerControls, ComposerModelPicker } from "./composer";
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

describe("the one list", () => {
  const models = [
    { value: "anthropic/claude-opus-5-5", label: "Claude Opus 5.5", provider: "anthropic", description: "Needs Claude Code", disabled: true, price: "$4/M" },
    { value: "openai/gpt-5.2", label: "GPT-5.2", provider: "openai", price: "$10/M" },
    { value: "zai/glm-5.3", label: "GLM 5.3", provider: "zai", description: "Available", price: "$0.60/M" },
  ];
  const picker = (props: Partial<React.ComponentProps<typeof ComposerModelPicker>> = {}) => <ComposerModelPicker value="zai/glm-5.3" onChange={() => {}} options={models} {...props} />;
  const names = () => screen.getAllByRole("option").map(row => row.querySelector(".tc-choice-name")?.textContent);
  beforeAll(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.scrollIntoView = () => {};
  });

  it("puts the one in use first and what cannot be used last, marks the chosen row and says why another cannot be", () => {
    const onChange = vi.fn();
    render(picker({ onChange }));
    fireEvent.click(screen.getByRole("button", { name: "Model GLM 5.3" }));
    expect(names()).toEqual(["GLM 5.3", "GPT-5.2", "Claude Opus 5.5"]);
    expect(screen.getByRole("option", { name: /GLM 5.3/ })).toHaveAttribute("aria-checked", "true");
    // A model with nothing to say about its use names its maker.
    expect(screen.getByRole("option", { name: /GPT-5.2/ })).toHaveTextContent("GPT-5.2OpenAI$10/M");
    const held = screen.getByRole("option", { name: /Claude Opus 5.5/ });
    expect(held).toHaveAttribute("aria-disabled", "true");
    expect(held).toHaveTextContent("Needs Claude Code");
    fireEvent.click(held);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("option", { name: /GPT-5.2/ }));
    expect(onChange).toHaveBeenCalledWith("openai/gpt-5.2");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("keeps a host's group in its place when none of its models can be used", () => {
    const [refused, usable] = models;
    render(picker({ value: "openai/gpt-5.2", options: [], groups: [{ key: "plan", label: "On your own plan", options: [refused!] }, { key: "more", label: "More models", options: [usable!] }] }));
    fireEvent.click(screen.getByRole("button", { name: "Model GPT-5.2" }));
    expect(screen.getAllByRole("group").map(group => group.getAttribute("aria-label"))).toEqual(["On your own plan", "More models"]);
  });

  it("finds a row by every word typed and says when nothing matches", () => {
    render(picker({ groups: [{ key: "qwen", label: "Qwen", options: [{ value: "qwen/qwen-3.8", label: "Qwen 3.8", provider: "qwen" }] }] }));
    fireEvent.click(screen.getByRole("button", { name: "Model GLM 5.3" }));
    expect(screen.getByRole("group", { name: "Qwen" })).toBeInTheDocument();
    const search = screen.getByRole("combobox", { name: "Find a model" });
    fireEvent.change(search, { target: { value: "5-2 openai" } });
    expect(names()).toEqual(["GPT-5.2"]);
    fireEvent.change(search, { target: { value: "qwen" } });
    expect(names()).toEqual(["Qwen 3.8"]);
    expect(screen.queryByRole("group", { name: "Qwen" })).toBeNull();
    fireEvent.change(search, { target: { value: "nothing like it" } });
    expect(screen.getByRole("status")).toHaveTextContent("No model matches. Try a maker, such as DeepSeek.");
  });

  it("says it is loading, then what failed, and tries again", () => {
    const onRetry = vi.fn();
    const { rerender } = render(picker({ loading: true, error: "" }));
    fireEvent.click(screen.getByRole("button", { name: "Model GLM 5.3" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading models…");
    rerender(picker({ error: "", onRetry }));
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t load the models.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

it("joins who answers in two rows, and leaves a composer that did not ask as it was", () => {
  const controls = <ComposerControls agent={{ value: "disco", label: "Disco" }} modelLabel="DeepSeek V4" modelProvider="deepseek" effort={3}
    harness={{ value: "opencode", options: [{ value: "opencode", label: "OpenCode" }], onChange: () => {} }} />;
  const box = (twoRows?: boolean) => <ChatComposer twoRows={twoRows} value="" onValueChange={() => {}} onSend={() => {}} controls={controls} />;
  const { container, rerender } = render(box());
  const one = screen.getByRole("button", { name: "Agent Disco, model DeepSeek V4, thinking High" });
  expect(one).toHaveTextContent("DeepSeek V4");
  expect(container.querySelector(".tc-composer")).not.toHaveAttribute("data-rows");
  rerender(box(true));
  const joined = screen.getByRole("button", { name: "Agent Disco, model DeepSeek V4, runs on OpenCode, thinking High" });
  expect(joined).toHaveAttribute("title", "Disco · DeepSeek V4 · OpenCode · High thinking");
  expect(joined.querySelector("strong")).toHaveTextContent(/^Disco$/);
  expect(joined).not.toHaveTextContent("DeepSeek");
  expect([...joined.querySelectorAll("[data-product-mark]")].map(mark => mark.getAttribute("data-product-mark"))).toEqual(["fallback", "deepseek", "opencode"]);
});
