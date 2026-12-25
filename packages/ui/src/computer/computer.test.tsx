import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Monitor } from "lucide-react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ComputerFrame, ControlTab, type PaneOption, PaneSwitcher } from ".";

const options: PaneOption[] = [
  { value: "desktop", label: "Desktop", icon: Monitor, picture: "/desktop.png", control: "needs" },
  { value: "files", label: "Files", icon: Monitor, badge: { text: "4", label: "4 changed" } },
  { value: "preview", label: "Preview", icon: Monitor, control: "agent" },
];
function Example() {
  const [value, setValue] = useState("files");
  return <PaneSwitcher aria-label="Parts" options={options} value={value} onValueChange={setValue} look="thumbnails" />;
}

describe("PaneSwitcher", () => {
  it("says in words what a ring or a count shows", () => {
    render(<Example />);
    expect(screen.getAllByRole("tab").map((tab) => tab.getAttribute("aria-label"))).toEqual(["Desktop, needs you", "Files, 4 changed", "Preview"]);
  });

  it("moves with the arrow keys, Home and End, past both ends", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const open = () => screen.getByRole("tab", { selected: true }).textContent;
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(open()).toContain("Preview");
    await user.keyboard("{ArrowRight}");
    expect(open()).toContain("Desktop");
    await user.keyboard("{End}");
    expect(open()).toContain("Preview");
    await user.keyboard("{Home}");
    expect(open()).toContain("Desktop");
  });
});

describe("ComputerFrame", () => {
  it("announces its tab, unless it is one of many", () => {
    const frame = (quiet?: boolean) => <ComputerFrame control="you" tab={<ControlTab title="You have control" quiet={quiet} />}>Screen</ComputerFrame>;
    const { rerender } = render(frame());
    expect(screen.getByRole("status")).toHaveTextContent("You have control");
    rerender(frame(true));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("takes an app's colour while it waits, and stays quiet for a red app, one with no colour, or none", () => {
    const own = (control: "agent" | "needs", app?: string) => {
      const { container, unmount } = render(<ComputerFrame control={control} app={app}>Screen</ComputerFrame>);
      const colour = container.querySelector(".cf")?.getAttribute("data-app-color");
      unmount();
      return colour;
    };
    expect(["slack", "github", "asana", "youtube", "ramp", undefined].map((app) => own("needs", app))).toEqual(["own", "ink", null, null, null, null]);
    expect(own("agent", "slack")).toBeNull();
  });
});
