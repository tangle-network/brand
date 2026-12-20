import { useSyncExternalStore, type ReactNode, type SVGProps } from "react";

export interface WorkshopGlyphProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  /** Square drawing size in CSS pixels. */
  size?: number | string;
  /** Move the working part when the reader allows motion. */
  animated?: boolean;
  /** Omit beside visible text. */
  label?: string;
}

/** Set --workshop-glyph-accent on any ancestor to change the enamel and working light. */
export const enamel = "var(--workshop-glyph-accent, var(--chat-gold))";

export function Drawing({ size = 48, animated: _animated, label, children, ...svg }:
  WorkshopGlyphProps & { children: ReactNode }) {
  const named = label || svg["aria-label"] || svg["aria-labelledby"];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 48 48"
      fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round"
      focusable="false" role={named ? "img" : undefined} aria-hidden={named ? undefined : true}
      aria-label={label} {...svg}>
      {children}
    </svg>
  );
}

const preference = "(prefers-reduced-motion: no-preference)";
function subscribe(notify: () => void) {
  const media = window.matchMedia?.(preference);
  media?.addEventListener("change", notify);
  return () => media?.removeEventListener("change", notify);
}
const allowsMotion = () => window.matchMedia?.(preference).matches ?? false;
const still = () => false;

/** Native SVG animation keeps the pivot in drawing coordinates at every size. */
export function Idle({ type, values }: { type?: "rotate" | "translate"; values?: string }) {
  const enabled = useSyncExternalStore(subscribe, allowsMotion, still);
  if (!enabled) return null;
  const timing = { dur: "2.2s", repeatCount: "indefinite", calcMode: "spline" as const,
    keyTimes: "0;.5;1", keySplines: ".42 0 .58 1;.42 0 .58 1" };
  return type
    ? <animateTransform attributeName="transform" type={type} values={values} {...timing} />
    : <animate attributeName="opacity" values="1;.68;1" {...timing} />;
}
