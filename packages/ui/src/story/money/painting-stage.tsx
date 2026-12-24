import type { CSSProperties, ReactNode } from 'react';

export interface Painting {
  src: string;
  srcSet?: string;
  /** The point to keep in view, in percent from the left and the top. */
  focus?: [number, number];
  /** How far to zoom into the painting; 1 covers the stage exactly. */
  zoom?: number;
}

const site = 'https://tangle.tools/images/';

/** The paintings in use on tangle.tools, by name. Each is served from the site and can be passed by name. */
export const paintings = {
  'company-switchyard': { src: `${site}company-switchyard.webp`, focus: [4, 92], zoom: 1.5 },
  'router-workshop': { src: `${site}router-workshop.webp`, focus: [50, 45] },
  'branch-press': { src: `${site}branch-press-1320.webp`, srcSet: `${site}branch-press-660.webp 660w, ${site}branch-press-1320.webp 1320w`, focus: [50, 50] },
  'compare-agent-runs': { src: `${site}compare-agent-runs.webp`, focus: [50, 50] },
  'agent-workspaces': { src: `${site}agent-workspaces.webp`, focus: [50, 50] },
  'indigo-atmosphere': { src: `${site}brand/atmospheres/tangle-atmosphere-indigo-01.webp`, focus: [50, 50] },
  'indigo-paper': { src: `${site}brand/atmospheres/tangle-paper-indigo-01.webp`, focus: [50, 50] },
} satisfies Record<string, Painting>;

export type PaintingName = keyof typeof paintings;

export interface PaintingStageProps {
  /** Optional decorative painting. Omit for a plain stage. */
  painting?: PaintingName | Painting;
  /** Keep the painting's own colors. By default it turns grey under a brand tint. */
  color?: boolean;
  /** Blur in px. Defaults to the `--tg-stage-blur` token. */
  blur?: number;
  /** night darkens the painting under a light component; day lightens it under a dark one. */
  tone?: 'night' | 'day';
  /** inset is a rounded plate inside the page column; full runs edge to edge. */
  bleed?: 'inset' | 'full';
  children: ReactNode;
  className?: string;
}

/** Sets any component over a blurred, toned painting. The painting is decoration and is hidden from assistive technology. */
export function PaintingStage({ painting, color, blur, tone, bleed = 'inset', children, className }: PaintingStageProps) {
  const art: Painting | undefined = typeof painting === 'string' ? paintings[painting] : painting;
  const [x, y] = art?.focus ?? [50, 50];
  const style = {
    '--tg-stage-x': `${x}%`,
    '--tg-stage-y': `${y}%`,
    '--tg-stage-zoom': art?.zoom ?? 1,
    ...(blur != null ? { '--tg-stage-blur': `${blur}px` } : {}),
  } as CSSProperties;
  return (
    <div className={`tg-stage${className ? ` ${className}` : ''}`} data-painted={art ? true : undefined} data-color={art && color ? true : undefined} data-tone={tone} data-bleed={bleed} style={style}>
      {art && <img className="tg-stage-art" src={art.src} srcSet={art.srcSet} sizes="100vw" alt="" aria-hidden="true" loading="lazy" decoding="async" />}
      <div className="tg-stage-content">{children}</div>
    </div>
  );
}
