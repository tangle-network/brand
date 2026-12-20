import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function PlugGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M4 38c10 6 17 2 16-6l-1-5" strokeWidth="5.6" />
      <path d="M4 38c10 6 17 2 16-6l-1-5" stroke={enamel} strokeWidth="2.5" />
      <path d="M13 25l5 8 7-4-5-8z" fill={enamel} />
      <path d="M12 20l14-10 9 4 1 8-14 11-9-5z" fill={enamel} fillOpacity=".45" />
      <path d="M12 20l10 4 13-10m-13 10v9m-6-10 3 1m-3 2 3 1" />
      <path d="M26 10l7-6 2 1-7 6zm8 3 6-6 2 1-6 6z" fill={enamel} strokeWidth="1.2" />
      <path d="M21 18l6-4" stroke={enamel} strokeWidth="2.8">
        {props.animated && <Idle />}
      </path>
    </Drawing>
  );
}
