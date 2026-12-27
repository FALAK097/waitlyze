"use client";

import { EChartsComposedChart } from "@/components/evilcharts/charts/echarts-composed-chart";
import { SERIES_COLORS } from "@/components/product/analytics-palette";

const chartConfig = {
  visitors: {
    label: "Visitors",
    colors: { light: [SERIES_COLORS.visitors], dark: [SERIES_COLORS.visitors] },
  },
  signups: {
    label: "Signups",
    colors: { light: [SERIES_COLORS.signups], dark: [SERIES_COLORS.signups] },
  },
};

const number = new Intl.NumberFormat();

export function EvilAreaChart({
  series,
  formatDate,
  responseLabel = "Signups",
  hideLegend = false,
  selectedDataKey,
  onSelectionChange,
}) {
  return (
    <EChartsComposedChart
      className="h-80 w-full"
      xDataKey="date"
      data={series}
      config={{ ...chartConfig, signups: { ...chartConfig.signups, label: responseLabel } }}
      curveType="monotone"
      animationType="left-to-right"
      barCategoryGap="28%"
      selectedDataKey={selectedDataKey}
      onSelectionChange={onSelectionChange}
    >
      <EChartsComposedChart.Grid />
      <EChartsComposedChart.XAxis dataKey="date" tickFormatter={(value) => formatDate(value)} />
      <EChartsComposedChart.YAxis minInterval={1} tickFormatter={(value) => number.format(value)} />
      {!hideLegend && <EChartsComposedChart.Legend isClickable />}
      <EChartsComposedChart.Tooltip />
      <EChartsComposedChart.Bar dataKey="visitors" radius={3} isClickable />
      <EChartsComposedChart.Line dataKey="signups" curveType="monotone" isClickable>
        <EChartsComposedChart.ActiveDot variant="colored-border" />
        <EChartsComposedChart.Dot variant="default" />
      </EChartsComposedChart.Line>
    </EChartsComposedChart>
  );
}
