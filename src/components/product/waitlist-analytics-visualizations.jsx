import dynamic from "next/dynamic";
import { useState } from "react";

import { SERIES_COLORS } from "@/components/product/analytics-palette";
import { EvilBarRows } from "@/components/product/evil-bar-chart";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { number } from "./waitlist-analytics-formatters";

const LazyEvilAreaChart = dynamic(
  () => import("@/components/product/evil-area-chart").then((module) => module.EvilAreaChart),
  {
    loading: () => (
      <div
        className="flex min-h-70 items-end gap-3 px-5 py-6"
        role="status"
        aria-label="Loading activity chart"
      />
    ),
  },
);
const LazyEvilPieChart = dynamic(
  () => import("@/components/product/evil-pie-chart").then((module) => module.EvilPieChart),
  {
    loading: () => (
      <div
        className="grid h-61.5 place-items-center border-t border-product-border-subtle p-6 text-center text-xs text-product-text-secondary"
        role="status"
        aria-label="Loading channel chart"
      />
    ),
  },
);
const LazyEvilWorldMap = dynamic(
  () => import("@/components/product/evil-world-map").then((module) => module.EvilWorldMap),
  {
    loading: () => (
      <div
        className="grid h-61.5 place-items-center border-t border-product-border-subtle p-6 text-center text-xs text-product-text-secondary"
        role="status"
        aria-label="Loading visitor map"
      />
    ),
  },
);

export function EvilAreaChart(props) {
  return <LazyEvilAreaChart {...props} />;
}

export function ActivitySeriesLegend({ selectedKey = null, onToggle, responseLabel = "Signups" }) {
  const items = [
    { key: "visitors", label: "Visitors", color: SERIES_COLORS.visitors },
    { key: "signups", label: responseLabel, color: SERIES_COLORS.signups },
  ];
  return (
    <div
      className="flex flex-wrap items-center gap-3 text-xs select-none"
      role="group"
      aria-label="Activity series"
    >
      {items.map((item) => {
        const dimmed = selectedKey !== null && selectedKey !== item.key;
        return (
          <Button
            key={item.key}
            type="button"
            variant="product-option"
            size="filter"
            aria-pressed={selectedKey === item.key}
            onClick={() => onToggle(selectedKey === item.key ? null : item.key)}
          >
            <span className={cn("inline-flex items-center gap-1.5", dimmed && "opacity-30")}>
              <span
                className="inline-block size-2 shrink-0 rounded-xs bg-(--legend-color)"
                style={{ "--legend-color": item.color }}
                aria-hidden="true"
              />
              {item.label}
            </span>
          </Button>
        );
      })}
    </div>
  );
}

export function EvilPieChart(props) {
  return <LazyEvilPieChart {...props} />;
}

export function EvilWorldMap(props) {
  return <LazyEvilWorldMap {...props} />;
}

const FUNNEL_WIDTH = 900;
const FUNNEL_HEIGHT = 200;
const FUNNEL_GAP = 8;

function funnelSegmentPath(normStart, normEnd, width, scale) {
  const center = FUNNEL_HEIGHT / 2;
  const startHeight = normStart * FUNNEL_HEIGHT * 0.44 * scale;
  const endHeight = normEnd * FUNNEL_HEIGHT * 0.44 * scale;
  const control = width * 0.55;

  return [
    `M 0 ${center - startHeight}`,
    `C ${control} ${center - startHeight}, ${width - control} ${center - endHeight}, ${width} ${center - endHeight}`,
    `L ${width} ${center + endHeight}`,
    `C ${width - control} ${center + endHeight}, ${control} ${center + startHeight}, 0 ${center + startHeight}`,
    "Z",
  ].join(" ");
}

export function FunnelChart({ data, showValues = true, showPercentage = true, showLabels = true }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  if (!data.length) return null;

  const firstValue = data[0]?.value ?? 0;
  const scaleValue = Math.max(firstValue, ...data.map((stage) => stage.value), 1);
  const norms = data.map((stage) => Math.max(stage.value, 0) / scaleValue);
  const segmentWidth = (FUNNEL_WIDTH - FUNNEL_GAP * (data.length - 1)) / data.length;
  const layerScales = [1, 0.65, 0.3];
  const layerOpacities = [0.18, 0.5, 0.84];

  return (
    <div className="analytics-funnel relative mt-1 w-full overflow-visible px-3 pt-1 pb-2">
      <svg
        aria-hidden="true"
        className="analytics-funnel__svg pointer-events-none"
        data-analytics-chart
        preserveAspectRatio="none"
        role="presentation"
        viewBox={`0 0 ${FUNNEL_WIDTH} ${FUNNEL_HEIGHT}`}
      >
        {data.map((stage, index) => {
          const normStart = norms[index] ?? 0;
          const normEnd = norms[Math.min(index + 1, data.length - 1)] ?? normStart;
          const x = (segmentWidth + FUNNEL_GAP) * index;
          const dimmed = hoveredIndex !== null && hoveredIndex !== index;

          return (
            <g
              key={stage.label}
              className="transition-opacity duration-150"
              opacity={dimmed ? 0.42 : 1}
              transform={`translate(${x}, 0)`}
            >
              {layerScales.map((layerScale, layerIndex) => (
                <path
                  key={`ring-${layerScale}`}
                  d={funnelSegmentPath(normStart, normEnd, segmentWidth, layerScale)}
                  fill="#5379a5"
                  opacity={layerOpacities[layerIndex]}
                />
              ))}
            </g>
          );
        })}
      </svg>

      {data.map((stage, index) => {
        const percentage =
          firstValue > 0 ? `${Math.round((stage.value / firstValue) * 100)}%` : "-";
        const dimmed = hoveredIndex !== null && hoveredIndex !== index;
        const detail = stage.detail ? ` ${stage.detail}.` : "";

        return (
          <TooltipProvider key={stage.label} delay={100}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    aria-label={`${stage.label}: ${number.format(stage.value)}, ${percentage} of visitors.${detail}`}
                    data-analytics-funnel-stage
                    variant="analytics-funnel-trigger"
                    size="analytics-funnel-trigger"
                    className="group"
                    onBlur={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(index)}
                    onPointerEnter={() => setHoveredIndex(index)}
                    onPointerLeave={() => setHoveredIndex(null)}
                    style={{
                      "--funnel-stage-left": `${(index / data.length) * 100}%`,
                      "--funnel-stage-width": `${100 / data.length}%`,
                      "--funnel-stage-opacity": dimmed ? 0.62 : 1,
                    }}
                  />
                }
              >
                {showValues ? (
                  <span className="grid place-items-center text-xs leading-none font-semibold text-product-text-primary tabular-nums">
                    {number.format(stage.value)}
                  </span>
                ) : null}
                {showPercentage ? (
                  <span className="grid place-items-center">
                    <span className="rounded-full bg-analytics-blue-soft px-2.5 py-1 text-micro leading-none font-semibold text-analytics-blue-ink tabular-nums shadow-sm ring-1 ring-analytics-blue/10 group-focus-visible:ring-2 group-focus-visible:ring-product-focus group-focus-visible:ring-offset-2">
                      {percentage}
                    </span>
                  </span>
                ) : null}
                {showLabels ? (
                  <span className="grid place-items-center px-1 text-center text-xs leading-tight font-medium text-product-text-primary">
                    {stage.label}
                  </span>
                ) : null}
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-60 whitespace-normal">
                <span className="grid gap-1">
                  <strong>{stage.label}</strong>
                  <span>
                    {number.format(stage.value)} · {percentage} of visitors
                  </span>
                  {stage.detail ? <span>{stage.detail}</span> : null}
                </span>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
    </div>
  );
}

export function RankedBars({ rows, empty, kind, metric = "visitors", limit = 5 }) {
  const sorted = rows
    .filter((row) => (metric === "signups" ? row.signups : row.visitors) > 0)
    .sort((a, b) => {
      const avalue = metric === "signups" ? a.signups : a.visitors;
      const bvalue = metric === "signups" ? b.signups : b.visitors;
      return bvalue - avalue || b.visitors - a.visitors || b.signups - a.signups;
    })
    .slice(0, limit);
  if (!sorted.length)
    return (
      <p className="grid h-61.5 place-items-center border-t border-product-border-subtle p-6 text-center text-xs text-product-text-secondary">
        {empty}
      </p>
    );
  return <EvilBarRows rows={sorted} kind={kind} metric={metric} />;
}
