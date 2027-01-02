import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { settle, springTo, type Moving } from "./spring";

let frames: FrameRequestCallback[] = [], clock = 0;
beforeEach(() => {
  frames = [];
  clock = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("requestAnimationFrame", (step: FrameRequestCallback) => frames.push(step));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => { frames[id - 1] = () => {}; });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
/** Runs what is waiting for the frame at this time. */
const frame = (at: number) => { const due = frames.splice(0); for (const step of due) step(at); };

it("follows the spring the surfaces had from motion 14.6", () => {
  // motion-dom's spring({ stiffness: 3600, damping: 120, velocity: 5 }) from 0 to 1, after 20 ms.
  expect(settle(0, 5, 1, 60, 0.02).at).toBeCloseTo(0.3674921549843756, 12);
  expect(settle(0, 0, 1, 60, 0.02).at).toBeCloseTo(0.33737273379315535, 12);
});

it("never passes its target, and rests on it exactly", () => {
  const moving: Moving<"x"> = { at: { x: 400 }, speed: { x: 0 } }, seen: number[] = [];
  let rested = 0;
  springTo(moving, { x: 0 }, 60, (at, rests) => { seen.push(at.x); rested += Number(rests); });
  for (let at = 1000; frames.length; at += 16) frame(at);
  expect(seen.every((x, n) => x >= 0 && (n === 0 || x <= seen[n - 1]!))).toBe(true);
  expect(moving).toEqual({ at: { x: 0 }, speed: { x: 0 } });
  expect(rested).toBe(1);
});

it("moves in its first frame, and starts over when that frame comes late", () => {
  const soon: Moving<"x"> = { at: { x: 400 }, speed: { x: 0 } }, late: Moving<"x"> = { at: { x: 400 }, speed: { x: 0 } };
  springTo(soon, { x: 0 }, 50, () => {});
  frame(1016);
  expect(soon.at.x).toBeCloseTo(settle(400, 0, 0, 50, 0.016).at, 9);
  frames = [];
  springTo(late, { x: 0 }, 50, () => {});
  frame(1300);
  expect(late.at.x).toBe(400);
});

it("turns around from where it is, at the speed it has", () => {
  const moving: Moving<"x"> = { at: { x: 400 }, speed: { x: 0 } };
  const stop = springTo(moving, { x: 0 }, 60, () => {});
  for (const at of [1000, 1016, 1032]) frame(at);
  const { x } = moving.at, speed = moving.speed.x;
  expect(speed).toBeLessThan(-1000);
  stop();
  clock = 2000;
  springTo(moving, { x: 400 }, 60, () => {});
  frame(2000);
  expect(moving.at.x).toBeCloseTo(x, 9);
  frame(2004);
  // It still goes the old way for a moment, as anything with a speed does.
  expect(moving.at.x).toBeLessThan(x);
});
