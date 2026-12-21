import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChatSidebarRow, ChatSidebarSection } from "./chat-sidebar";

describe("Chat history", () => {
  it("keeps dates and running work together below the complete title", () => {
    render(<ChatSidebarRow label="Eastern ridge after rainfall" status={{ kind: "running", elapsed: "4 min" }} time="Tue"/>);
    const row = screen.getByRole("button", { name: /Eastern ridge after rainfall/ });
    const detail = within(row).getByText("Tue").parentElement!;
    expect(within(detail).getByText("Running 4 min")).toBeVisible();
    expect(within(detail).queryByText("Eastern ridge after rainfall")).toBeNull();
  });

  it("uses a plain group heading or an optional full-row disclosure", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ChatSidebarSection label="Recents" count={3} presentation="group" open={false}>History</ChatSidebarSection>);
    expect(screen.getByRole("heading", { name: "Recents" })).toHaveTextContent(/^Recents$/);
    expect(screen.getByText("History")).toBeVisible();
    rerender(<ChatSidebarSection label="Recents" count={3}>History</ChatSidebarSection>);
    const trigger = screen.getByRole("button", { name: "Recents" });
    await user.tab();
    await user.keyboard(" ");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("History")).not.toBeVisible();
    expect(trigger.querySelector("svg")).toBeNull();
    expect(trigger).toHaveTextContent("Show");
  });

  it("keeps an unnamed chat reachable and shows a legacy date", async () => {
    const user = userEvent.setup();
    render(<><ChatSidebarRow label="" status={{ kind: "time", text: "2h" }} selected/>
      <ChatSidebarRow label="Sample review" status={{ kind: "reply" }} link={<a href="#review"/>}/></>);
    await user.tab();
    expect(screen.getByRole("button", { name: "Untitled chat 2h" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Sample review Needs you" })).toHaveFocus();
  });
});
