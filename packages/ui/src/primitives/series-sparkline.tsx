import * as React from "react";
import { chartPresentation } from "../presentation";
import { cn } from "../lib/utils";
import {
  chartSeries,
  seriesAreaPath,
  seriesLinePath,
  seriesScale,
  type ChartSample,
} from "../lib/series";

export type SeriesSparklineProps = Omit<React.SVGAttributes<SVGSVGElement>, "points"> & {
  points: ChartSample[];
  /** Accessible name; also rendered as the svg title. */
  label: string;
};

/** Inline trend glyph: viewBox-scaled, currentColor against `text-primary`. */
const SeriesSparkline = React.forwardRef<SVGSVGElement, SeriesSparklineProps>(
  ({ points, label, className, ...props }, ref) => {
    const { primary, samples, extent } = chartSeries(points);
    const width = 120;
    const height = 36;
    const pad = 3;
    const scale = seriesScale(extent, width, height, pad);
    const values = primary.flat();
    return (
      <svg
        ref={ref}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio={values.length ? "none" : "xMinYMid meet"}
        role="img"
        aria-label={label}
        className={cn(chartPresentation.sparkline, className)}
        {...props}
      >
        <title>{label}</title>
        <desc>{primary.length ? `${values.length} readings, latest ${values[values.length - 1]!.value}.` : "No readings available."}
          {samples.length > values.length && ` ${samples.length - values.length} unavailable.`}
        </desc>
        {!values.length && (
          <text x="3" y="22" fontSize="var(--font-size-xs, 12px)" fill="currentColor" className={chartPresentation.axis}>
            {samples.length ? "Readings unavailable" : "No readings yet"}
          </text>
        )}
        {primary.map((segment, index) => {
          const placed = segment.map(({ at, value }) => ({ x: scale.x(at), y: scale.y(value) }));
          const last = placed[placed.length - 1]!;
          return (
            <g key={index}>
              {placed.length > 1 && <>
                <path d={seriesAreaPath(placed, height - pad)} fill="currentColor" className={chartPresentation.area} stroke="none" />
                <path d={seriesLinePath(placed)} fill="none" stroke="currentColor" strokeWidth="1.5"
                  strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </>}
              {(placed.length === 1 || index === primary.length - 1) &&
                <circle cx={last.x} cy={last.y} r="2" fill="currentColor" />}
            </g>
          );
        })}
      </svg>
    );
  },
);
SeriesSparkline.displayName = "SeriesSparkline";

export { SeriesSparkline };
