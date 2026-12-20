import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ComposerControls } from "./composer";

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
