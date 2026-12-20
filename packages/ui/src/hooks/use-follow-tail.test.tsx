import { act, fireEvent, render, screen } from "@testing-library/react";
import { useCallback, useRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useFollowTail } from "./use-follow-tail";

// jsdom has no layout, so this pane reports the sizes a browser would: 400 px tall, holding `rows` px of
// content, with scrollTop clamped the way a browser clamps it.
const VIEW = 400;
let rows = 1000;
let resized: Array<() => void> = [];
const bottom = () => rows - VIEW;

function Pane({ requireScrollInput = false }: { requireScrollInput?: boolean }) {
  const pane = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    pane.current = node;
    if (!node) return;
    let top = 0;
    Object.defineProperties(node, {
      scrollHeight: { get: () => rows },
      clientHeight: { get: () => VIEW },
      scrollTop: { get: () => top, set: (value: number) => { top = Math.max(0, Math.min(value, bottom())); } },
    });
  }, []);
  const { atBottom } = useFollowTail(pane, { content: "one", requireScrollInput });
  return <div ref={attach} data-testid="pane" data-at-bottom={String(atBottom)} />;
}

function open(props?: { requireScrollInput?: boolean }) {
  render(<Pane {...props} />);
  const pane = screen.getByTestId("pane");
  expect(pane.scrollTop).toBe(bottom());
  return pane;
}
const scrollUp = (pane: HTMLElement, by: number) => { pane.scrollTop -= by; fireEvent.scroll(pane); };
const reportResize = () => act(() => { for (const report of resized) report(); });

beforeEach(() => {
  rows = 1000;
  resized = [];
  vi.stubGlobal("ResizeObserver", class {
    constructor(report: () => void) { resized.push(report); }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => vi.unstubAllGlobals());

it("keeps the bottom when content grows before the opening scroll is reported", () => {
  const pane = open();
  // A web font arrives: every row is taller. The browser then reports the scroll from opening at the bottom.
  rows = 1240;
  fireEvent.scroll(pane);
  reportResize();
  expect(pane.scrollTop).toBe(bottom());
  expect(pane).toHaveAttribute("data-at-bottom", "true");
});

it("lets the reader ease away from the bottom one pixel at a time", () => {
  const pane = open();
  for (let step = 0; step < 90; step++) scrollUp(pane, 1);
  expect(pane.scrollTop).toBe(bottom() - 90);
  expect(pane).toHaveAttribute("data-at-bottom", "false");
  // Having left, they stay where they are reading when more content arrives.
  rows = 1240;
  reportResize();
  fireEvent.scroll(pane);
  expect(pane.scrollTop).toBe(510);
});

it("lets the reader leave the bottom in one move", () => {
  const pane = open();
  scrollUp(pane, 200);
  expect(pane.scrollTop).toBe(bottom() - 200);
  expect(pane).toHaveAttribute("data-at-bottom", "false");
});

it("lets a wheel take the reader away where only scroll input may release the bottom", () => {
  const pane = open({ requireScrollInput: true });
  fireEvent.wheel(pane, { deltaY: -60 });
  scrollUp(pane, 60);
  rows = 1240;
  reportResize();
  expect(pane.scrollTop).toBe(540);
  expect(pane).toHaveAttribute("data-at-bottom", "false");
});
