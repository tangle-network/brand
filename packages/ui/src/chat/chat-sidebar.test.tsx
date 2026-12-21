import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChatSidebarRow } from "./chat-sidebar";

describe("Chat history", () => {
  it("keeps dates and running work together below the complete title", () => {
    render(<ChatSidebarRow label="Eastern ridge after rainfall" status={{ kind: "running", elapsed: "4 min" }} time="Tue"/>);
    const row = screen.getByRole("button", { name: /Eastern ridge after rainfall/ });
    const detail = within(row).getByText("Tue").parentElement!;
    expect(within(detail).getByText("Running 4 min")).toBeVisible();
    expect(within(detail).queryByText("Eastern ridge after rainfall")).toBeNull();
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
