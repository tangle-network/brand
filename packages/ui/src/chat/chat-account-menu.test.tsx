// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatAccountMenu } from "./chat-account-menu";

describe("ChatAccountMenu in a compact app header", () => {
  it("names its avatar trigger and only offers appearance modes supported by the app", () => {
    render(<ChatAccountMenu compact defaultOpen name="Rowan Vale" initials="RV"
      appearance={{ value: "light", modes: ["light"], onChange: vi.fn() }} />);
    // An open modal menu hides its trigger from the accessibility tree until dismissal.
    expect(document.querySelector('button[aria-label="Rowan Vale"]')).toBeTruthy();
    expect(screen.getByRole("menuitemradio", { name: "Light" })).toBeChecked();
    expect(screen.getAllByRole("menuitemradio")).toHaveLength(1);
  });
});
