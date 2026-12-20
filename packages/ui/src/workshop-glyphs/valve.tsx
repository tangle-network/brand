import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function ValveGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M5 31l6-4 3 2v9l-6 4-3-2zm9-1 6-1q4-6 10-1l6 .5 4-3 3 1v10l-5 4-3-1v-3l-9-1q-4 3-8-1l-4-.5z" fill="currentColor" fillOpacity=".34" />
      <path d="M8 42v-9l6-4m21 0v7m3 4V30l5-4M22 27v-8l5-1v9m-8 0 11 .8m-8-4 5 .4" />
      <g>
        {props.animated && <Idle type="rotate" values="0 24 15;8 24 15;0 24 15" />}
        <ellipse cx="24" cy="15" rx="14" ry="8" fill="none" />
        <ellipse cx="24" cy="14" rx="14" ry="8" stroke={enamel} strokeWidth="3" />
        <path d="M12 12l12 2 10-4m-10 4 7 5m-7-5-8 5" />
        <ellipse cx="24" cy="14" rx="2.4" ry="1.7" fill={enamel} />
      </g>
    </Drawing>
  );
}
