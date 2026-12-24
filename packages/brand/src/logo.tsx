import * as React from "react";
import { knot, knotGradientIds, wordmark, wordmarkWidth } from "./knot.js";

export interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "full" | "icon";
  suffix?: string | null;
  className?: string;
}

/** `full` draws the knot at the size it has in `icon`, so both variants take the same room. */
const sizeConfig = {
  sm: { icon: 24, full: 20 },
  md: { icon: 28, full: 23 },
  lg: { icon: 36, full: 29 },
  xl: { icon: 48, full: 39 },
} as const;

/**
 * Inter this many times the logo's height has capitals as tall as the drawn
 * ones: they stand 70 of its 127 units, and Inter's stand 0.727 of an em.
 */
const NAME_EM = 0.76;

export interface TangleKnotProps {
  size?: number;
  className?: string;
  /** Omit for a decorative mark. Supply a name when the mark conveys identity. */
  label?: string;
}

function KnotShapes() {
  const ids = knotGradientIds(`tk-${React.useId()}`);
  return <>
    <defs>{knot.gradients.map((g,i)=><linearGradient key={ids[i]} id={ids[i]} {...g} gradientUnits="userSpaceOnUse">
      {knot.stops.map((color,index)=><stop key={color} offset={index} stopColor={color}/>)}
    </linearGradient>)}</defs>
    {knot.paths.map((path,i)=><path key={i} {...path} fill={`url(#${ids[i]})`}/>)}
  </>;
}

export function TangleKnot({size = 32, className, label = "Tangle"}: TangleKnotProps) {
  return <svg width={size} height={size} viewBox={knot.viewBox} fill="none"
    xmlns="http://www.w3.org/2000/svg" className={className} focusable="false"
    role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={!label || undefined}>
    {label && <title>{label}</title>}
    <KnotShapes />
  </svg>;
}

export interface TangleWordmarkProps {
  /** Height in pixels; the width follows. */
  height?: number;
  className?: string;
  /** Pass "" where a link or heading around it already says Tangle. */
  label?: string;
  style?: React.CSSProperties;
}

/** The official logo: the knot and the drawn name. The name takes the text colour around it. */
export function TangleWordmark({height = 26, className, label = "Tangle", style}: TangleWordmarkProps) {
  return <svg width={wordmarkWidth(height)} height={height} viewBox={wordmark.viewBox} fill="none"
    xmlns="http://www.w3.org/2000/svg" className={className} style={style} focusable="false"
    role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={!label || undefined}>
    <KnotShapes />
    <path d={wordmark.d} fill="currentColor" />
  </svg>;
}

export function Logo({
  size = "md",
  variant = "full",
  suffix = null,
  className,
}: LogoProps) {
  const cfg = sizeConfig[size];

  if (variant === "icon") {
    return <TangleKnot size={cfg.icon} className={className} />;
  }

  return (
    <div className={["flex items-center", className].filter(Boolean).join(" ")} style={{ minHeight: cfg.icon }}>
      <div className="flex items-baseline gap-1">
        {/* The drawn letters stand 27 units above the logo's lower edge, so this puts the suffix on their line. */}
        <span className="shrink-0" style={{ lineHeight: 0 }}>
          <TangleWordmark height={cfg.full} style={{ display: "inline", verticalAlign: -cfg.full * 27 / 127 }} />
        </span>
        {suffix ? (
          <span
            className="font-medium text-[var(--accent-text)]"
            style={{ fontSize: Math.round(cfg.full * NAME_EM), lineHeight: 1 }}
          >
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  );
}
