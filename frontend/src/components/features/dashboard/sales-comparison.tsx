"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { SalesRank } from "@/types";

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

const COLORS = ["#93C5FD", "#6EE7B7", "#C4B5FD", "#FCD34D"];

export default function SalesComparison({ data }: { data: SalesRank[] }) {
  const names = data.map((d) => d.name);
  const datasets = ["试驾", "订单", "交付"].map((label, i) => ({
    label,
    data: data.map((d) =>
      i === 0 ? d.test_drives : i === 1 ? d.orders : d.deliveries
    ),
  }));

  const option: Record<string, unknown> = {
    tooltip: { trigger: "axis" },
    legend: {
      bottom: 0,
      icon: "roundRect",
      itemWidth: 12,
      itemHeight: 3,
      textStyle: { color: "#6B7280", fontSize: 11 },
    },
    grid: { left: 0, right: 8, top: 8, bottom: 32 },
    xAxis: {
      type: "category",
      data: names,
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: "#F3F4F6" } },
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
    },
    series: datasets.map((ds, i) => ({
      name: ds.label,
      type: "bar",
      data: ds.data,
      barWidth: 16,
      barGap: "30%",
      itemStyle: {
        color: COLORS[i],
        borderRadius: [4, 4, 0, 0],
      },
      emphasis: {
        itemStyle: { color: COLORS[i] },
      },
    })),
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">今日业绩对比</h3>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 240 }} notMerge />
    </div>
  );
}
