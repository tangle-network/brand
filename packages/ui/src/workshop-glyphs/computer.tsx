import { Drawing, enamel, Idle, type WorkshopGlyphProps } from "./drawing";

export function ComputerGlyph(props: WorkshopGlyphProps) {
  return (
    <Drawing {...props}>
      <path d="M38 25c7-1 6 8 3 10s-7 0-8 1" stroke={enamel} strokeWidth="2.3" />
      <path d="M9 10l6-4 23 1.5q2 .2 2 2.5v17l-6 4V14q0-2-2-2z" fill="currentColor" fillOpacity=".2" />
      <path d="M9 10q-2-.1-2 2v15q0 2 2 2l23 2q2 .1 2-2V14q0-2-2-2z M11 14q-1 0-1 1v8q0 1 1 1l17 1.5q1 0 1-1v-8q0-1-1-1z" fillRule="evenodd" fill={enamel} fillOpacity=".53" />
      <path d="M14 17l2 2-2 1.5m5 1 4 .3" stroke={enamel}>
        {props.animated && <Idle />}
      </path>
      <path d="M10 26.5l4 .3m2 .2 2 .2" strokeWidth="1" />
      <path d="M29 28h1m7-13 1-.6m-1 4 1-.6M17 30v3l10 .8v-3" />
      <path d="M8 32l24 2 6 5v2l-4 1-29-2v-3z" fill={enamel} fillOpacity=".44" />
      <path d="M10 34l19 1.5m-4 2.4 6 .5" strokeDasharray="1 2.5" />
      <path d="M6 38l28 2 4-1m-26-3 9 .7" />
    </Drawing>
  );
}
