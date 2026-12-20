import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ChatComposer, ComposerControls } from "./composer";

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
