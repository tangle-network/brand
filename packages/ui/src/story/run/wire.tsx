import type { ComponentPropsWithoutRef } from 'react';

export interface WireProps extends Omit<ComponentPropsWithoutRef<'g'>, 'children'> {
  /** SVG path in the parent viewBox. The wire follows the same route in both directions. */
  d: string;
  /** Bundle siblings use staggered pulses. Orbit uses a 100-unit square and lights both directions. */
  variant?: 'board' | 'bundle' | 'orbit';
  /** Set to off for an idle connection. */
  flow?: 'forward' | 'reverse' | 'both' | 'off';
  /** Keep the lights in place, including in a still frame of a running board. */
  still?: boolean;
  /** Normalize the pulse spacing for paths drawn in different coordinate systems. */
  pathLength?: number;
}

/** One cable in an SVG diagram. The caller places the endpoints. An interactive wire has
 * a wider hit target and shares its action with the corresponding keyboard control. */
export function Wire({
  d, variant = 'board', flow = variant === 'orbit' ? 'both' : 'forward', still,
  pathLength = variant === 'orbit' ? 100 : undefined, className, onClick, ...attrs
}: WireProps) {
  return (
    <g {...attrs} className={className ? `sr-wire ${className}` : 'sr-wire'} onClick={onClick}
      data-variant={variant} data-still={still || undefined}>
      <path className="sr-wire-case" d={d} />
      <path className="sr-wire-core" d={d} />
      {(flow === 'forward' || flow === 'both') && <path className="sr-wire-pulse" pathLength={pathLength} d={d} />}
      {(flow === 'reverse' || flow === 'both') && <path className="sr-wire-pulse" data-return="" pathLength={pathLength} d={d} />}
      {onClick && <path className="sr-wire-hit" d={d} />}
    </g>
  );
}
