import { render } from "@testing-library/react";
import { Globe } from "lucide-react";
import { describe, expect, it } from "vitest";
import { IconTile, initialsOf } from "./icon-tile";

describe("IconTile", () => {
  it.each([
    ["xs", "size-5"],
    ["sm", "size-6"],
    ["md", "size-8"],
    ["lg", "size-10"],
    ["xl", "size-16"],
    ["2xl", "size-20"],
  ] as const)("renders size %s as %s", (size, cls) => {
    const { container } = render(<IconTile size={size} name="Tangle Network" />);
    expect(container.firstElementChild).toHaveClass(cls);
  });

  it("scales the glyph with the large sizes", () => {
    const { container } = render(<IconTile size="2xl" tone="cyan" icon={<Globe />} />);
    expect(container.firstElementChild?.className).toContain("[&_svg]:size-10");
  });

  it("shows a seeded picture and is decorative without a label", () => {
    const { container } = render(<IconTile size="xl" name="Acme Robotics" />);
    const tile = container.firstElementChild;
    expect(tile?.querySelector("[data-identicon]")).toBeTruthy();
    expect(tile).toHaveAttribute("aria-hidden", "true");
  });

  it("is an image with an accessible name when labelled", () => {
    const { getByRole } = render(<IconTile size="xl" name="Acme" label="Acme" />);
    expect(getByRole("img", { name: "Acme" })).toBeInTheDocument();
  });

  it("keeps an emoji whole in the initials", () => {
    expect(initialsOf("🦊")).toBe("🦊");
  });
});

describe("named identity", () => {
  it("uses the record id even when the name changes", () => {
    const { container, rerender } = render(<IconTile name="Research lead" seed="profile-7" />);
    const mark = () => container.querySelector("svg")!.innerHTML;
    const original = mark();
    rerender(<IconTile name="Lead reviewer" seed="profile-7" />);
    expect(mark()).toBe(original);
    rerender(<IconTile name="Lead reviewer" seed="profile-8" />);
    expect(mark()).not.toBe(original);
  });

  it("uses catalog artwork before the generated fallback", () => {
    const { container } = render(<IconTile name="Claude Code" seed="profile-7" />);
    expect(container.querySelector("[data-product-mark='claude-code']")).toBeTruthy();
    expect(container.querySelector("[data-identicon]")).toBeNull();
  });
});
