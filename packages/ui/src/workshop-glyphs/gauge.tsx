import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function GaugeGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M7 36l6-3 23 1 5 4-6 4-28-2z" fill={enamel} fillOpacity=".55" />
      <path d="M7 36l28 2 6-2m-6 2v4" />
      <path d="M18 7q8-5 16 1c9 5 9 18 2 24l-6 3c12-10 7-30-12-28z" fill="currentColor" fillOpacity=".22" />
      <ellipse cx="22" cy="21" rx="14" ry="15" fill={enamel} fillOpacity=".52" />
      <path d="M12 23a10.5 11 0 1 1 20-2" strokeWidth="1" />
      <path d="M13 21l2 .2m-.5-6 2 1.4m4-6v2.5m7 .5-1.6 2m4.7 3.3-2 .4" />
      <g stroke={enamel}>
        {props.animated && <Idle type="rotate" values="0 22 23;-18 22 23;0 22 23" />}
        <path d="M19 26l10-13-6 12z" fill={enamel} />
      </g>
      <circle cx="22" cy="23" r="1.6" fill="currentColor" />
      <path d="M17 29.5l10 .7v3l-10-.7z" fill="currentColor" />
      <path d="M18 32l7 .5c0 3-3 4-2 6l-7-.5c-1-2 2-4 2-6z" fill={enamel} strokeWidth="1.15" />
    </Drawing>
  );
}
