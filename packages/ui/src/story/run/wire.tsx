import { useEffect, useRef, type CSSProperties, type ComponentPropsWithoutRef } from 'react';

export interface WireAppearance {
  /** A CSS colour, normally a product theme token. */
  color?: string;
  /** A CSS filter such as drop-shadow(0 0 6px var(--brand-glow)). */
  glow?: string;
  /** Duration of one travelling pulse, e.g. "1.8s". */
  speed?: string;
  look?: 'spring' | 'ink' | 'desk' | 'lamp';
}

export interface WireProps extends WireAppearance, Omit<ComponentPropsWithoutRef<'g'>, 'children' | keyof WireAppearance> {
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
  pathLength = variant === 'orbit' ? 100 : undefined, className, onClick, color, glow, speed, look = 'spring', style, ...attrs
}: WireProps) {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => node.toggleAttribute('data-offscreen', !entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const appearance = { ...style, ...(color && { '--wire-core': color }), ...(glow && { '--wire-glow': glow }),
    ...(speed && { '--wire-duration': speed }) } as CSSProperties;
  return (
    <g {...attrs} ref={ref} style={appearance} data-look={look} className={className ? `sr-wire ${className}` : 'sr-wire'} onClick={onClick}
      data-variant={variant} data-still={still || undefined}>
      <path className="sr-wire-case" d={d} />
      <path className="sr-wire-core" d={d} />
      {(flow === 'forward' || flow === 'both') && <path className="sr-wire-pulse" pathLength={pathLength} d={d} />}
      {(flow === 'reverse' || flow === 'both') && <path className="sr-wire-pulse" data-return="" pathLength={pathLength} d={d} />}
      {onClick && <path className="sr-wire-hit" d={d} />}
    </g>
  );
}
