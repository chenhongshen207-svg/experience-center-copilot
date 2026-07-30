"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { TrendPoint } from "@/types";
import { formatDate } from "@/lib/utils";

echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

const LINE_COLORS = ["#3B82F6", "#10B981", "#8B5CF6", "#F59E0B"];
const LABELS = ["进店", "试驾", "订单", "交付"];
const KEYS: (keyof TrendPoint)[] = ["store_visits", "test_drives", "orders", "deliveries"];

export default function TrendChart({ data }: { data: TrendPoint[] }) {
  const option: Record<string, unknown> = {
    tooltip: { trigger: "axis" },
    legend: {
      bottom: 0,
      icon: "roundRect",
      itemWidth: 12,
      itemHeight: 3,
      textStyle: { color: "#6B7280", fontSize: 12 },
    },
    grid: { left: 0, right: 8, top: 8, bottom: 32 },
    xAxis: {
      type: "category",
      data: data.map((d) => formatDate(d.date)),
      axisLine: { lineStyle: { color: "#E5E7EB" } },
      axisTick: { show: false },
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: "#F3F4F6" } },
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
    },
    series: KEYS.map((key, i) => ({
      name: LABELS[i],
      type: "line",
      data: data.map((d) => (d[key] as number) || 0),
      smooth: true,
      symbol: "circle",
      symbolSize: 4,
      lineStyle: { width: 2, color: LINE_COLORS[i] },
      itemStyle: { color: LINE_COLORS[i] },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: `${LINE_COLORS[i]}14` },
          { offset: 1, color: `${LINE_COLORS[i]}02` },
        ]),
      },
    })),
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">近 7 天趋势</h3>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 280 }} notMerge />
    </div>
  );
}
