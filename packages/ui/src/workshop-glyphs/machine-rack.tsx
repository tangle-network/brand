import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function MachineRackGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M8 15c-7-2-7 8-1 9m1 1c-6-2-7 7-1 9" stroke={enamel} strokeWidth="2.5" />
      <path d="M8 10l7-5 25 2v30l-7 6-25-3z" fill="currentColor" fillOpacity=".17" />
      <path d="M8 10l25 2 7-5m-7 5v31m3-28 1-.7m-1 4 1-.7M12 41v2m17-1v2" />
      <path d="M20 6V4q0-2 2.5-2T25 4v2.5z" fill={enamel} />
      {[0, 9, 18].map(y => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path d="M11 13l19 1.5v6.2l-19-1.5z" fill={enamel} fillOpacity=".58" />
          <path d="M13.5 16l8 .6" strokeDasharray="1 2.1" />
          <circle cx="26" cy="17" r="1.4" fill={enamel} stroke="none">
            {props.animated && y === 9 && <Idle />}
          </circle>
        </g>
      ))}
    </Drawing>
  );
}
