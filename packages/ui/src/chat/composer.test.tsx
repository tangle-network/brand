import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ChatComposer, ChoiceField, ChoicePanel, type ChoiceFieldProps } from "./composer";
import { resolveThinkingStop, ThinkingLine, thinkingStopLabel } from "./thinking";

vi.mock("../hooks/use-phone", () => ({ usePhone: () => false }));
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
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
  const onChange = vi.fn();
  const line = (harness: "claude-code" | "codex" | "cli-base", value: string) =>
    <ThinkingLine modelLabel="Any model" harness={harness} value={value} onChange={onChange}
      model={harness === "codex" ? { id: "openai/gpt-5.2" } : undefined} />;
  const { rerender } = render(line("claude-code", "ultracode"));
  expect(onChange).not.toHaveBeenCalled();
  rerender(line("codex", "ultracode"));
  expect(onChange).toHaveBeenLastCalledWith("xhigh");
  rerender(line("codex", "xhigh"));
  // What runs in place of the wish is said, not only shown.
  expect(screen.getByRole("status")).toHaveTextContent(/Extra high/);
  rerender(line("cli-base", "xhigh"));
  expect(onChange).toHaveBeenLastCalledWith(undefined);
  expect(screen.queryByRole("radiogroup")).toBeNull();
  rerender(line("claude-code", "xhigh"));
  expect(onChange).toHaveBeenLastCalledWith("ultracode");
  rerender(line("claude-code", "ultracode"));
  // A level the host loads later is the person's saved choice.
  rerender(line("claude-code", "low"));
  expect(screen.getByRole("radio", { name: "Low" })).toBeChecked();
});

describe("the one list", () => {
  const models = [
    { value: "anthropic/claude-opus-5-5", label: "Claude Opus 5.5", provider: "anthropic", trouble: "Needs Claude Code", disabled: true, price: "$4/M" },
    { value: "openai/gpt-5.2", label: "GPT-5.2", provider: "openai", price: "$10/M" },
    { value: "zai/glm-5.3", label: "GLM 5.3", provider: "zai", price: "$0.60/M" },
  ];
  const field = (props: Partial<ChoiceFieldProps> = {}) => <ChoiceField aria-label="Model" value="zai/glm-5.3" onChange={() => {}} options={models} {...props} />;
  const open = () => fireEvent.click(screen.getByRole("button", { name: "Model" }));
  const names = () => screen.getAllByRole("option").map(row => row.querySelector(".tc-choice-name")?.textContent);

  it("puts the one in use first and leaves the rest in the host's order, and one that cannot be used cannot be chosen", () => {
    const onChange = vi.fn();
    render(field({ onChange }));
    open();
    expect(names()).toEqual(["GLM 5.3", "Claude Opus 5.5", "GPT-5.2"]);
    expect(screen.getByRole("option", { name: /GLM 5.3/ })).toHaveAttribute("aria-checked", "true");
    const held = screen.getByRole("option", { name: /Claude Opus 5.5/ });
    expect(held).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(held);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("option", { name: /GPT-5.2/ }));
    expect(onChange).toHaveBeenCalledWith("openai/gpt-5.2");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("finds a row by every word typed, and says when nothing matches", () => {
    render(field({ groups: [{ key: "qwen", label: "Qwen", options: [{ value: "qwen/qwen-3.8", label: "Qwen 3.8", provider: "qwen" }] }] }));
    open();
    expect(screen.getByRole("group", { name: "Qwen" })).toBeInTheDocument();
    const search = screen.getByRole("combobox");
    fireEvent.change(search, { target: { value: "5-2 openai" } });
    expect(names()).toEqual(["GPT-5.2"]);
    fireEvent.change(search, { target: { value: "qwen" } });
    expect(names()).toEqual(["Qwen 3.8"]);
    expect(screen.queryByRole("group", { name: "Qwen" })).toBeNull();
    fireEvent.change(search, { target: { value: "nothing like it" } });
    expect(screen.queryByRole("option")).toBeNull();
    expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
  });

  it("says it is loading, then what failed, and tries again", () => {
    const onRetry = vi.fn();
    const { rerender } = render(field({ loading: true, error: "" }));
    open();
    expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(field({ error: "", onRetry }));
    fireEvent.click(within(screen.getByRole("alert")).getByRole("button"));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

it("joins who answers in two rows, and leaves a composer that did not ask as it was", () => {
  const one = (value: string, label: string, more = {}) => ({ value, onChange: () => {}, options: [{ value, label, ...more }] });
  const controls = <ChoicePanel agent={one("disco", "Disco")} model={one("deepseek/v4", "DeepSeek V4", { provider: "deepseek" })} program={one("opencode", "OpenCode")}
    thinking={{ wish: "high", stops: ["off", "low", "medium", "high"] }} />;
  const box = (twoRows?: boolean) => <ChatComposer twoRows={twoRows} value="" onValueChange={() => {}} onSend={() => {}} controls={controls} />;
  const { container, rerender } = render(box());
  const button = screen.getByRole("button", { name: "Agent Disco, model DeepSeek V4, thinking High" });
  expect(button).toHaveTextContent("DeepSeek V4");
  expect(container.querySelector(".tc-composer")).not.toHaveAttribute("data-rows");
  rerender(box(true));
  const joined = screen.getByRole("button", { name: "Agent Disco, model DeepSeek V4, runs on OpenCode, thinking High" });
  expect(joined).toHaveAttribute("title", "Disco · DeepSeek V4 · OpenCode · High thinking");
  expect(joined.querySelector("strong")).toHaveTextContent(/^Disco$/);
  expect(joined).not.toHaveTextContent("DeepSeek");
  expect([...joined.querySelectorAll("[data-product-mark]")].map(mark => mark.getAttribute("data-product-mark"))).toEqual(["fallback", "deepseek", "opencode"]);
});
