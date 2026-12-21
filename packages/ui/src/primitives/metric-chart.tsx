import * as React from "react";
import { chartPresentation } from "../presentation";
import { cn } from "../lib/utils";
import {
  chartSeries,
  seriesAreaPath,
  seriesLinePath,
  seriesMean,
  seriesScale,
  type ChartSample,
} from "../lib/series";

export interface ChartReferenceLine {
  value: number;
  label?: string;
  /** Which reading the line applies to for a dual series. A secondary line
   * on a single-reading series is not drawn. */
  series?: "primary" | "secondary";
}

export type MetricChartProps = Omit<React.SVGAttributes<SVGSVGElement>, "points"> & {
  points: ChartSample[];
  /** Accessible name; also rendered as the svg title. */
  title: string;
  /** Unit noun for the generated description ("bpm", "ms"). */
  unit?: string;
  /** Fraction digits for tick labels and the description. Defaults to a
   * maximum of two. */
  decimals?: number;
  referenceLines?: ChartReferenceLine[];
  /** Overrides the generated <desc> summary. */
  description?: string;
  formatValue?: (value: number) => string;
  formatTime?: (at: number) => string;
};

const defaultTimeLabel = (at: number) =>
  new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const defaultValueLabel =
  (decimals?: number) =>
  (value: number) =>
    value.toLocaleString(
      undefined,
      decimals === undefined
        ? { maximumFractionDigits: 2 }
        : { minimumFractionDigits: decimals, maximumFractionDigits: decimals },
    );

/**
 * A labelled line chart: y gridlines, x date ticks, optional dashed
 * reference lines and a dotted secondary series for dual readings
 * (`value2`). Hand-rolled SVG, viewBox-scaled, currentColor throughout.
 */
const MetricChart = React.forwardRef<SVGSVGElement, MetricChartProps>(
  (
    {
      points,
      title,
      unit,
      decimals,
      referenceLines,
      description,
      formatValue,
      formatTime,
      className,
      ...props
    },
    ref,
  ) => {
    const element = React.useRef<SVGSVGElement>(null);
    React.useImperativeHandle(ref, () => element.current!, []);
    const [width, setWidth] = React.useState(680);
    React.useEffect(() => {
      if (!element.current || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry && entry.contentRect.width > 0) setWidth(entry.contentRect.width);
      });
      observer.observe(element.current);
      return () => observer.disconnect();
    }, []);
    const height = 260;
    const padX = 46;
    const padY = 16;
    const { primary, secondary, samples, extent } = chartSeries(points, referenceLines);
    const dual = secondary.length > 0;
    const lines = (referenceLines ?? []).filter(
      (line) => Number.isFinite(line.value) && (line.series !== "secondary" || dual),
    );
    // Plot box runs right of the y-label gutter; x() is box-local, hence +padX.
    const plot = seriesScale(extent, width - padX - 8, height, padY);
    const xAt = (at: number) => padX + plot.x(at);
    const yAt = plot.y;
    const { lo, hi, tLo, tHi } = extent;
    const ticks = Array.from(
      { length: 4 },
      (_, index) => lo + ((hi - lo) * (index + 1)) / 5,
    );
    const xTicks = [tLo, tLo + (tHi - tLo) / 2, tHi];
    const valueLabel = formatValue ?? defaultValueLabel(decimals);
    const timeLabel = formatTime ?? defaultTimeLabel;
    const values = primary.flat().map((point) => point.value);
    const describe =
      description ?? (values.length === 0 ? `${title}: No primary readings available.` :
      `${title}: ${values.length} readings from ${timeLabel(tLo)} to ${timeLabel(tHi)}, ` +
        `min ${valueLabel(values.reduce((min, v) => Math.min(min, v), Infinity))}, ` +
        `max ${valueLabel(values.reduce((max, v) => Math.max(max, v), -Infinity))}, ` +
        `average ${valueLabel(seriesMean(values) ?? 0)}${unit ? ` ${unit}` : ""}.` + (samples.length > values.length ? ` ${samples.length - values.length} unavailable.` : ""));
    return (
      <svg
        ref={element}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={title}
        className={cn(chartPresentation.root, className)}
        {...props}
      >
        <title>{title}</title>
        <desc>{describe}</desc>
        {!primary.length && !secondary.length && (
          <text x="50%" y="50%" textAnchor="middle" fill="currentColor" fontSize="var(--font-size-sm, 14px)" className={chartPresentation.axis}>
            {samples.length ? "No readings available" : "No readings yet"}
          </text>
        )}
        {(primary.length > 0 || secondary.length > 0) && (
          <>
            {ticks.map((tick) => (
              <g key={tick} className={chartPresentation.axis}>
                <line
                  x1={padX}
                  x2={width - 8}
                  y1={yAt(tick)}
                  y2={yAt(tick)}
                  stroke="currentColor"
                  strokeWidth="1"
                  className={chartPresentation.gridLine}
                />
                <text
                  x={padX - 8}
                  y={yAt(tick) + 4}
                  textAnchor="end"
                  fontSize="var(--font-size-xs, 12px)"
                  fill="currentColor"
                >
                  {valueLabel(tick)}
                </text>
              </g>
            ))}
            {xTicks.map((tick, index) => (
              <text
                key={tick}
                className={chartPresentation.axis}
                fontSize="var(--font-size-xs, 12px)"
                fill="currentColor"
                x={xAt(tick)}
                y={height - 4}
                textAnchor={
                  index === 0
                    ? "start"
                    : index === xTicks.length - 1
                      ? "end"
                      : "middle"
                }
              >
                {timeLabel(tick)}
              </text>
            ))}
            {lines.map((line, index) => (
              <g key={line.label ?? index} className={chartPresentation.axis}>
                <line
                  x1={padX}
                  x2={width - 8}
                  y1={yAt(line.value)}
                  y2={yAt(line.value)}
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="5 4"
                  className={chartPresentation.referenceLine}
                />
                {line.label && (
                  <text
                    x={width - 12}
                    y={yAt(line.value) - 5}
                    textAnchor="end"
                    fontSize="var(--font-size-xs, 12px)"
                    fill="currentColor"
                  >
                    {line.label}
                  </text>
                )}
              </g>
            ))}
            {[primary, secondary].map((segments, channel) =>
              segments.map((segment, index) => {
                const placed = segment.map(({ at, value }) => ({ x: xAt(at), y: yAt(value) }));
                const last = placed[placed.length - 1]!;
                return (
                  <g key={`${channel}-${index}`} className={channel ? "text-[color:var(--chart-series-2)]" : "text-[color:var(--chart-series-1)]"}>
                    {placed.length > 1 && <>
                      {channel === 0 && <path d={seriesAreaPath(placed, yAt(lo))} fill="currentColor" className={chartPresentation.area} />}
                      <path d={seriesLinePath(placed)} fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinejoin="round" strokeLinecap="round" strokeDasharray={channel ? "2 5" : undefined} />
                    </>}
                    {(placed.length === 1 || (channel === 0 && index === segments.length - 1)) &&
                      <circle cx={last.x} cy={last.y} r="3.5" fill="currentColor" />}
                  </g>
                );
              })
            )}
          </>
        )}
      </svg>
    );
  },
);
MetricChart.displayName = "MetricChart";

export { MetricChart };
