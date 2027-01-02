/** Where each channel is and how fast it moves, per second. */
export interface Moving<Channel extends string> {
  at: Record<Channel, number>;
  speed: Record<Channel, number>;
}

/** A critically damped spring after `seconds`: the fastest way to a target without swinging. From rest it never passes it. */
export function settle(from: number, speed: number, target: number, frequency: number, seconds: number) {
  const gap = from - target, pull = speed + frequency * gap, left = Math.exp(-frequency * seconds);
  return { at: target + (gap + pull * seconds) * left, speed: (speed - frequency * pull * seconds) * left };
}

/**
 * Moves every channel to its target on one frame clock and keeps `moving` current, so a start in the middle of another
 * goes on from the same place at the same speed. Returns what stops it.
 */
export function springTo<Channel extends string>(moving: Moving<Channel>, target: Record<Channel, number>, frequency: number, draw: (at: Record<Channel, number>, rests: boolean) => void) {
  const from = { ...moving.at }, pushed = { ...moving.speed }, channels = Object.keys(target) as Channel[];
  // The first frame already shows a step, unless it came so late that the step would be a jump.
  let began = performance.now(), first = true, frame = 0;
  const step = (now: number) => {
    if (first && now - began > 40) began = now;
    first = false;
    let rests = true;
    for (const channel of channels) {
      const next = settle(from[channel], pushed[channel], target[channel], frequency, Math.max(0, now - began) / 1000);
      const still = Math.abs(next.at - target[channel]) < 0.001 && Math.abs(next.speed) < 0.01;
      moving.at[channel] = still ? target[channel] : next.at;
      moving.speed[channel] = still ? 0 : next.speed;
      rests &&= still;
    }
    draw(moving.at, rests);
    if (!rests) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
