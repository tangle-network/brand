import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buttonVariants } from "../presentation";
import { Button } from "./button";

afterEach(cleanup);

describe("one primary button", () => {
  it("renders the sandbox name with the default fill, so every primary is the same button", () => {
    for (const size of ["sm", "default", "lg", "icon"] as const) {
      expect(buttonVariants({ variant: "sandbox", size })).toBe(buttonVariants({ variant: "default", size }));
    }
    render(<><Button>Default</Button><Button variant="sandbox">Sandbox</Button></>);
    expect(screen.getByText("Sandbox").className).toBe(screen.getByText("Default").className);
    expect(screen.getByText("Sandbox").className).toContain("bg-primary");
    expect(screen.getByText("Sandbox").className).not.toContain("btn-primary-bg");
  });
});
