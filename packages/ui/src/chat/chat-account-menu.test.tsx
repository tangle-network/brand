// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatAccountMenu } from "./chat-account-menu";

describe("ChatAccountMenu in a compact app header", () => {
  it("names its avatar trigger and only offers appearance modes supported by the app", () => {
    render(<ChatAccountMenu compact defaultOpen name="Rowan Vale" initials="RV"
      balance={{ amount: "$10", detail: "available", summary: "$10 left" }}
      appearance={{ value: "light", modes: ["light"], onChange: vi.fn() }} />);
    // An open modal menu hides its trigger from the accessibility tree until dismissal.
    const trigger = document.querySelector('button[aria-label="Account for Rowan Vale"]');
    expect(trigger).toHaveAccessibleDescription("$10 left");
    expect(screen.getByRole("menuitemradio", { name: "Light" })).toBeChecked();
    expect(screen.getAllByRole("menuitemradio")).toHaveLength(1);
  });
  it("uses only the actions the host supplies and keeps custom children", () => {
    render(<ChatAccountMenu defaultOpen name="Rowan Vale" initials="RV"
      items={[{ label: "Profile", href: "#profile" }]} footerItems={[]}>
      <span>Workspace details</span>
    </ChatAccountMenu>);
    expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveAttribute("href", "#profile");
    expect(screen.getByText("Workspace details")).toBeVisible();
    expect(screen.queryByRole("menuitem", { name: "Models and keys" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Help" })).not.toBeInTheDocument();
  });

});

describe("account appearance before React mounts", () => {
  it("restores the returning person's choice and follows system for a new person", async () => {
    const { createAccountAppearance } = await import("../primitives/theme-toggle");
    const account = createAccountAppearance("rowan");
    localStorage.setItem("tangle:appearance:rowan:look", "desk");
    localStorage.setItem("tangle:appearance:rowan:mode", "light");
    Function(account.initialScript)();
    expect(document.documentElement.dataset.theme).toBe("desk-light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    Function(createAccountAppearance("sam", "dark").initialScript)();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.dataset.chatLook).toBe("spring");
    localStorage.clear();
  });
});
