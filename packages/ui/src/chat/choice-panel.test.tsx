import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ChoicePanelExample, type PanelExampleProps } from "./choice-panel.example";
import { ChoiceField, ChoiceList, type ComposerChoice } from "./composer";

vi.mock("../hooks/use-phone", () => ({ usePhone: () => false }));
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
});

const onChoose = vi.fn();
beforeEach(() => onChoose.mockClear());
const open = async (props: PanelExampleProps = {}) => {
  render(<ChoicePanelExample onChoose={onChoose} {...props} />);
  fireEvent.click(document.querySelector(".tc-control")!);
  return screen.findByRole("dialog");
};
const row = (kind: "agent" | "model") => document.querySelector<HTMLElement>(`[data-opens="${kind}"]`)!;
const names = () => screen.getAllByRole("option").map(option => option.querySelector(".tc-choice-name")!.textContent);
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe("the panel for who answers", () => {
  it("opens a list in its place, chooses with the keyboard and returns to the message", async () => {
    await open();
    fireEvent.click(row("model"));
    expect(screen.getByRole("combobox")).toHaveFocus();
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-checked", "true");
    press("ArrowDown");
    press("Enter");
    expect(onChoose).toHaveBeenCalledWith("model", "google/gemini-4-argon");
    await closed();
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
  });

  it("goes back one list at a time with Escape and with Backspace, and keeps its place", async () => {
    const panel = await open();
    fireEvent.click(row("model"));
    fireEvent.click(within(panel).getByRole("button", { name: /OpenCode/ }));
    expect(names()).toContain("Codex");
    press("Backspace");
    expect(screen.getByRole("combobox")).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(row("model")).toHaveFocus());
    expect(onChoose).not.toHaveBeenCalled();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await closed();
  });

  it("finds agents, models and programs by typing, and what needs a key only then", async () => {
    await open({ crew: 40 });
    fireEvent.click(row("model"));
    expect(names()).not.toContain("Claude Opus 5.6");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    row("agent").focus();
    press("c");
    const search = screen.getByRole("combobox");
    expect(search).toHaveValue("c");
    fireEvent.change(search, { target: { value: "claude" } });
    // The way to add a plan names Claude too, and comes after what a name answers.
    expect(names().slice(0, 4)).toEqual(["Claude Code", "Claude Opus 5.6", "Claude Sonnet 5.6", "Claude Haiku 5.5"]);
    fireEvent.click(screen.getByRole("option", { name: /Claude Code/ }));
    expect(onChoose).toHaveBeenCalledWith("program", "claude-code");
    await closed();
  });

  it("returns to rest when what was typed is deleted", async () => {
    await open();
    row("agent").focus();
    press("r");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "" } });
    expect(row("agent")).toBeInTheDocument();
  });

  it("moves between its rows and leaves the arrows of the thinking line alone", async () => {
    await open();
    row("agent").focus();
    press("ArrowDown");
    expect(row("model")).toHaveFocus();
    press("ArrowDown");
    expect(document.activeElement).toHaveAttribute("role", "radio");
    const before = document.activeElement;
    press("ArrowRight");
    expect(document.activeElement).not.toBe(before);
    expect(document.activeElement).toHaveAttribute("aria-checked", "true");
    press("ArrowUp");
    expect(row("model")).toHaveFocus();
  });

  it("cannot choose a model that stopped, and one button changes to another", async () => {
    await open({ state: "stopped" });
    fireEvent.click(row("model"));
    const stopped = screen.getByRole("option", { name: /DeepSeek V4.1 Flash/ });
    expect(stopped).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(stopped);
    expect(onChoose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: /Gemini 3.8 Flash/ }));
    await closed();
    fireEvent.click(document.querySelector(".tc-control")!);
    expect(row("model")).toHaveTextContent("Gemini 3.8 Flash");
  });

  it("offers balance beside the models it would pay for, and only that when nothing else can answer", async () => {
    await open({ state: "empty" });
    fireEvent.click(row("model"));
    for (const option of screen.getAllByRole("option").slice(1)) expect(option).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByRole("button", { name: "Add balance" }));
    expect(onChoose).toHaveBeenCalledWith("opened", "billing");
    await closed();
  });

  it("shows only the program and the way on when the program is gone", async () => {
    const panel = await open({ state: "gone" });
    expect(row("agent")).toBeNull();
    expect(within(panel).getAllByRole("button")).toHaveLength(1);
    fireEvent.click(within(panel).getByRole("button"));
    expect(onChoose).toHaveBeenCalledWith("opened", "branch");
    await act(async () => {});
  });
});

describe("a row's price", () => {
  const priced = (price: ComposerChoice["price"], description?: string): ComposerChoice => ({ value: "xai/grok-4.7", label: "Grok 4.7", price, description });
  const read = (choice: ComposerChoice) => {
    const { unmount } = render(<ChoiceList kind="model" value="" onChange={() => {}} options={[choice]} />);
    const option = screen.getByRole("option"), found = { price: option.querySelector(".tc-choice-price")?.firstChild?.textContent, line: option.querySelector(".tc-choice-detail")?.textContent };
    unmount();
    return found;
  };
  it.each([
    [{ in: .45, out: 1.8 }, "$0.45", "$1.80"], [{ in: 4, out: 20 }, "$4", "$20"], [{ in: .0375, out: .15 }, "$0.0375", "$0.15"], [{ in: 1250, out: 2500 }, "$1,250", "$2,500"],
  ])("reads %j as %s, and %s for answers", (price, large, answers) => {
    const { price: shown, line } = read(priced(price));
    expect(shown).toBe(large);
    expect(line).toContain(answers);
  });
  it("leaves a price with its own unit and a host's own line as they are", () => {
    expect(read(priced("$0.04/image"))).toEqual({ price: "$0.04", line: "xAI" });
    expect(read(priced({ in: 2, out: 6 }, "On your plan")).line).toBe("On your plan");
  });
  it("shows no price where the person's own plan pays, whatever the plan is called", () => {
    expect(read({ ...priced({ in: 2, out: 6 }), paidBy: "Your Claude Max 20x plan" })).toEqual({ price: undefined, line: "xAI" });
  });
});

it("opens the same list from a form, and an entry that opens something is never the value", async () => {
  const onChange = vi.fn(), onOpen = vi.fn();
  render(<ChoiceField aria-label="Model" value="xai/grok-4.7" onChange={onChange}
    options={[{ value: "xai/grok-4.7", label: "Grok 4.7" }, { value: "add", label: "Add a key", onOpen }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Model" }));
  fireEvent.click(screen.getByRole("option", { name: /Add a key/ }));
  expect(onOpen).toHaveBeenCalledOnce();
  expect(onChange).not.toHaveBeenCalled();
});

it("changes the program from the list of models in a form", async () => {
  const onChange = vi.fn(), onProgram = vi.fn();
  render(<ChoiceField aria-label="Model" value="xai/grok-4.7" onChange={onChange} options={[{ value: "xai/grok-4.7", label: "Grok 4.7" }]}
    program={{ value: "pi", onChange: onProgram, options: [{ value: "pi", label: "Pi" }, { value: "codex", label: "Codex" }, { value: "amp", label: "Amp", disabled: true }] }} />);
  fireEvent.click(screen.getByRole("button", { name: "Model" }));
  fireEvent.click(screen.getByRole("button", { name: /Works in Pi/ }));
  fireEvent.click(screen.getByRole("option", { name: "Amp" }));
  expect(onProgram).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("option", { name: "Codex" }));
  expect(onProgram).toHaveBeenCalledExactlyOnceWith("codex");
  expect(onChange).not.toHaveBeenCalled();
  await closed();
});
