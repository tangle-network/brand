import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function CableKnotGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M7 34C1 28 6 21 15 25S31 42 39 34s-2-18-11-13l-8 6" strokeWidth="6" />
      <path d="M7 34C1 28 6 21 15 25S31 42 39 34s-2-18-11-13l-8 6" stroke={enamel} strokeWidth="3" />
      <path d="M13 32c7-4 13-13 11-19S11 6 10 13s9 13 16 11l10-5" strokeWidth="6" />
      <path d="M13 32c7-4 13-13 11-19S11 6 10 13s9 13 16 11l10-5" stroke={enamel} strokeWidth="3" />
      <g transform="rotate(-25 36 19)">
        <rect x="34" y="16" width="7" height="6" rx="1" fill={enamel} />
        <path d="M41 17h3v4h-3m-4-4v3" />
      </g>
      <path d="M8 32l6-3 2 4-6 3z" fill={enamel}>
        {props.animated && <Idle />}
      </path>
    </Drawing>
  );
}
