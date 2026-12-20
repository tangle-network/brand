import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function PaperTicketGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M17 8q1-3 5-2l17 3 3 4-3 3-4-1-4 22-4 4-5-2-4 1-5-3-5 1 6-30z" fill="currentColor" fillOpacity=".13" />
      <path d="M14 8l19 3q2-4 6-2m-6 2-5 24-4 3-5-2-4 1-5-3-5 1 6-25q.5-2 3-2z" fill={enamel} fillOpacity=".51" />
      <path d="M15 14l12 2m-13 3 8 1.4m-9 4.5 12 2" strokeDasharray="1 2.5" />
      <g>
        {props.animated && <Idle />}
        <path d="M13 29l8 1.4" strokeWidth="2.5" />
      </g>
    </Drawing>
  );
}
