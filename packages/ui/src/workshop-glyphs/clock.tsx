import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function ClockGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M8 14l6-5 22 1q4 0 4 4v18l-6 6-24-1q-3-.2-3-4V17q0-2 1-3z" fill={enamel} fillOpacity=".35" />
      <path d="M8 14l23 1q3 0 3 3v20m1-24 4-3m-2 9 1-.7m-1 4 1-.7M11 38l-1 3q3 2 7 .5l-1-3m12 .5-1 3q3 2 7 0l-2-4" />
      <path d="M16 10v-2l1-1V5q0-3 3-3t3 3v3l2 1v2z" fill={enamel} fillOpacity=".42" />
      <path d="M10 12l18 1.4m-10-6 4 .4" stroke={enamel} />
      <ellipse cx="20.5" cy="25" rx="10" ry="10.5" fill={enamel} fillOpacity=".76" />
      <path d="M21 17v1m-8 6.5 1 .2m14 .7-1 .1m-7 6v1" />
      <path d="M16 21l5 4" />
      <path d="M21 25l4-6">
        {props.animated && <Idle type="rotate" values="0 21 25;12 21 25;0 21 25" />}
      </path>
      <circle cx="21" cy="25" r="1" fill="currentColor" />
    </Drawing>
  );
}
