import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function PressGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M6 17l6-7 25 1 5 4v20l-7 5-28-2z" fill="currentColor" fillOpacity=".16" />
      <path d="M8 14l1-9 24 1 4 2-1 8-3 1 1-8-22-1-1 6z" fill={enamel} fillOpacity=".45" />
      <path d="M6 17l28 2 8-4m-8 4 1 21M11 14l23 1.5" />
      <path d="M9 19l21 1v8L9 27z" fill={enamel} fillOpacity=".36" />
      <path d="M11 23l16 1" strokeWidth="3.5" />
      <g>
        {props.animated && <Idle type="translate" values="0 0;0 1.2;0 0" />}
        <path d="M12 24l14 1c0 3-2 5-4 8s0 5 1 6l-15-1c-4-6 4-9 4-14z" fill={enamel} />
        <path d="M12 30l9 .6m-11 3 8 .5" strokeDasharray="1 2.5" />
      </g>
      <path d="M28 31l3 .2m-3 2.6 3 .2" />
      <circle cx="38" cy="25" r="2" fill={enamel} /><path d="M38 27v4l4 1" />
    </Drawing>
  );
}
