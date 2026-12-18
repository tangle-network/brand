import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommandRow, CopyChip } from "./command-row";
import { InstallRow } from "../marketing/install-row";
import { copyText } from "../utils/copy-text";

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});
afterEach(() => {
  cleanup();
  document.getSelection()?.removeAllRanges();
});

describe("CommandRow", () => {
  it("is ink, draws the $ outside the text, and names what Copy copies", () => {
    const { container } = render(<CommandRow command="npm install -g tangle" copyLabel="Copy install command" />);
    const row = container.firstElementChild!;
    expect(row).toHaveAttribute("data-code-scheme", "dark");
    expect(row.querySelector(".tangle-command-prompt")).toHaveAttribute("aria-hidden", "true");
    expect(row.querySelector(".tangle-command-prompt")!.textContent).toBe("");
    expect(row.querySelector("code")!.textContent).toBe("npm install -g tangle");
    const copy = screen.getByRole("button", { name: "Copy install command" });
    expect(copy).toHaveAttribute("data-copy-size", "word");
    expect(copy).toHaveAttribute("data-copy-state", "idle");
  });

  it("copies the command only, then reads done, and keeps its name once the feedback ends", async () => {
    render(<CommandRow command="tangle login" copyLabel="Copy login command" />);
    const copy = screen.getByRole("button", { name: "Copy login command" });
    fireEvent.click(copy);
    await waitFor(() => expect(copy).toHaveAttribute("data-copy-state", "done"));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith("tangle login");
    expect(copy).toHaveAccessibleName("Copied");
  });

  it("copies on a click anywhere on the row, but not while the reader has text selected", async () => {
    const { container } = render(<CommandRow command="tangle run" />);
    const code = container.querySelector("code")!;
    const range = document.createRange();
    range.selectNodeContents(code);
    document.getSelection()!.addRange(range);
    fireEvent.click(code);
    expect(writeText).not.toHaveBeenCalled();
    document.getSelection()!.removeAllRanges();
    fireEvent.click(code);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("tangle run"));
  });

  it("reads failed when the clipboard refuses, and never tries a second way", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<CommandRow command="tangle run" />);
    const copy = screen.getByRole("button", { name: "Copy command" });
    fireEvent.click(copy);
    await waitFor(() => expect(copy).toHaveAttribute("data-copy-state", "failed"));
    expect(screen.getByRole("status")).toHaveTextContent("Copy failed");
    await expect(copyText("x")).resolves.toBe(false);
  });

  it("keeps the old InstallRow name working", () => {
    render(<InstallRow command="tangle --help" />);
    expect(screen.getByRole("button", { name: "Copy command" })).toHaveAttribute("data-copy-size", "word");
  });
});

describe("CopyChip", () => {
  it("is the 32px icon control by default and reports done from the same helper", async () => {
    render(<CopyChip text="sk_example" label="Copy example key" />);
    const copy = screen.getByRole("button", { name: "Copy example key" });
    expect(copy).toHaveAttribute("data-copy-size", "icon");
    fireEvent.click(copy);
    await waitFor(() => expect(copy).toHaveAttribute("data-copy-state", "done"));
    expect(writeText).toHaveBeenCalledWith("sk_example");
  });
});
