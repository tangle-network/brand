import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function LampGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M20 38l7-3 15 1-6 4z" stroke={enamel} fill={enamel} fillOpacity=".25" />
      <path d="M5 38l7-3 10 2v3l-7 3-10-2z" fill="currentColor" fillOpacity=".15" />
      <path d="M5 38l10 2 7-3m-7 3v3M10 35l4-19-3-3-3 21m7-21 4-5 11 1 1 3M12 12l5-7 15 2 2 4" />
      <circle cx="13" cy="14" r="2.5" fill={enamel} />
      <g fill={enamel} stroke="none">
        {props.animated && <Idle />}
        <path d="M24 24l-6 14q13 6 27-1l-5-13z" opacity=".09" />
        <path d="M28 24l-4 12 13 1-1-13z" opacity=".08" />
        <ellipse cx="32" cy="37" rx="11" ry="2" opacity=".25" />
        <path d="M29 24a3.5 3.5 0 0 0 7 0z" />
      </g>
      <path d="M22 22q3-8 9-9v-2l4 .3v2q5 2 7 9z" fill={enamel} fillOpacity=".68" />
      <ellipse cx="32" cy="22.5" rx="10" ry="2.2" fill={enamel} />
      <path d="M26 19q2-3 4-4m3-.2q2.5 2 3.2 4" />
    </Drawing>
  );
}
