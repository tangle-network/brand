import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChatSidebar, ChatSidebarRow, ChatSidebarSection } from "./chat-sidebar";

describe("Chat history", () => {
  it("describes hidden requests and running work without renaming a folded section", () => {
    const sidebar = (open: boolean) => <ChatSidebar label="Workspace" header="Notebook" account="Account"
      collapsed={false} onCollapsedChange={() => {}} phoneOpen={false} onPhoneOpenChange={() => {}}
      sections={[{ id: "recent", label: "Recent", count: 4, open, onOpenChange: () => {}, rows: [
        { id: "survey", label: "Trail survey", status: { kind: "running" } },
        { id: "east", label: "East ridge", status: { kind: "reply" } },
        { id: "west", label: "West ridge", status: { kind: "reply" } },
        { id: "archive", label: "Archive", status: { kind: "finished", text: "Finished" } },
      ] }]}>Notes</ChatSidebar>;
    const { rerender } = render(sidebar(false));
    const toggle = screen.getByRole("button", { name: "Recent" });
    expect(toggle).toHaveAccessibleDescription("2 need you 1 working");
    rerender(sidebar(true));
    expect(toggle).not.toHaveAccessibleDescription();
    expect(screen.getByRole("button", { name: "East ridge" })).toHaveAccessibleDescription("Needs you");
  });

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
    expect(screen.getByRole("button", { name: "Untitled chat" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Untitled chat" })).toHaveAccessibleDescription("2h");
    await user.tab();
    expect(screen.getByRole("link", { name: "Sample review" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Sample review" })).toHaveAccessibleDescription("Needs you");
  });

  it("names a chat by its title alone and describes its pin, state, last words and time", () => {
    render(<>
      <ChatSidebarRow label="Saved workspace proof" time="now" link={<a href="#saved"/>}/>
      <ChatSidebarRow label="Field notes" pinned time="5m" detail="Checked every station" status={{ kind: "finished", text: "Finished" }} link={<a href="#notes"/>}/>
      <ChatSidebarRow label="Inbox" kind="navigation" trailing="3" link={<a href="#inbox"/>}/>
      <ChatSidebarRow label="Shown title" time="1h" link={<a href="#named" aria-label="Host name"/>}/>
    </>);
    const saved = screen.getByRole("link", { name: "Saved workspace proof" });
    expect(saved).toHaveAccessibleName("Saved workspace proof");
    expect(saved).toHaveAccessibleDescription("now");
    expect(within(saved).getByText("now")).toBeVisible();
    const notes = screen.getByRole("link", { name: "Field notes" });
    expect(notes).toHaveAccessibleDescription("Pinned Finished Checked every station 5m");
    expect(screen.getByRole("link", { name: "Inbox" })).toHaveAccessibleDescription("3");
    expect(screen.getByRole("link", { name: "Host name" })).toHaveAccessibleDescription("1h");
  });

  it("keeps a button row's state in its description beside the host's own description", () => {
    render(<><span id="host-note">Shared with you</span>
      <ChatSidebarRow label="Sample review" status={{ kind: "reply" }} aria-describedby="host-note"/></>);
    const row = screen.getByRole("button", { name: "Sample review" });
    expect(row).toHaveAccessibleDescription("Shared with you Needs you");
  });
});
