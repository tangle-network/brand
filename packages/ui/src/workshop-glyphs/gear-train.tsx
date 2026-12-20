import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function GearTrainGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M4 35l5-3 30 1 5 4-6 5-34-3z" fill={enamel} fillOpacity=".35" />
      <path d="M4 35l34 3 6-1m-6 1v4M9 34l5-12 5 1 3 12m6 .5 3-19 4-1 1 19" />
      <g>
        {props.animated && <Idle type="rotate" values="0 16 24;45 16 24;0 16 24" />}
        <Wheel cx={16} cy={24} radius={10.5} />
      </g>
      <g>
        {props.animated && <Idle type="rotate" values="0 32 17;-60 32 17;0 32 17" />}
        <Wheel cx={32} cy={17} radius={8.5} />
      </g>
    </Drawing>
  );
}

function Wheel({ cx, cy, radius }: { cx: number; cy: number; radius: number }) {
  const teeth = radius > 9 ? 8 : 6;
  const points = Array.from({ length: teeth * 4 }, (_, i) => {
    const angle = (i / (teeth * 4)) * 2 * Math.PI;
    const r = i % 4 === 1 || i % 4 === 2 ? radius : radius * .77;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)].join(",");
  }).join(" ");
  return (
    <>
      <polygon points={points} fill={enamel} fillOpacity=".8" />
      <circle cx={cx} cy={cy} r={radius * .50} fill="currentColor" fillOpacity=".32" />
      {[0, 120, 240].map(angle => (
        <path key={angle} d={`M${cx} ${cy}h${radius * .47}`} transform={`rotate(${angle} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r="1" fill="currentColor" stroke="none" />
    </>
  );
}
