import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function LoomGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M4 33l8-5 29 2 3 4-7 6-33-3z" fill="currentColor" fillOpacity=".16" />
      <path d="M5 33l31 3 8-2m-8 2v4M8 33V14l4-3 2 1v19m20 4V14l4-3 2 2v18" />
      <path d="M7 12l5-4 28 2 1 4-5 3-28-2z" fill={enamel} fillOpacity=".65" />
      <path d="M14 17l-1 8m5-8-1 8m5-8-1 8m5-8-1 8m5-7-1 8" />
      <path d="M13 26l17 1c-1 5-4 8-6 9l-17-2q5-2 6-8z" fill={enamel} fillOpacity=".63" />
      <g>
        {props.animated && <Idle type="translate" values="0 0;3 .2;0 0" />}
        <path d="M9 24l5-2 15 1 3 2-5 1-15-1z" fill={enamel} />
      </g>
    </Drawing>
  );
}
