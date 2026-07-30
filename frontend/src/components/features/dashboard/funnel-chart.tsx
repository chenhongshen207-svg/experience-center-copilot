"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { TrendPoint } from "@/types";

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

export default function FunnelChart({ data }: { data: TrendPoint[] }) {
  const latest = data[data.length - 1];
  if (!latest) return null;

  const stages = [
    { label: "进店", value: latest.store_visits, color: "#DBEAFE" },
    { label: "试驾", value: latest.test_drives, color: "#BFDBFE" },
    { label: "订单", value: latest.orders, color: "#93C5FD" },
    { label: "交付", value: latest.deliveries, color: "#60A5FA" },
  ];

  const maxVal = stages[0].value || 1;
  const option = {
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { left: 56, right: 24, top: 8, bottom: 4 },
    xAxis: {
      type: "value",
      max: maxVal,
      splitLine: { show: false },
      axisLabel: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: "category",
      data: stages.map((s) => s.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#6B7280", fontSize: 12, fontWeight: 500 },
      inverse: true,
    },
    series: [
      {
        type: "bar",
        data: stages.map((s) => ({
          value: s.value,
          itemStyle: {
            color: s.color,
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: "right",
            color: "#374151",
            fontSize: 13,
            fontWeight: 600,
            formatter: "{c}",
          },
        })),
        barWidth: 32,
        barCategoryGap: "20%",
      },
    ],
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">今日转化漏斗</h3>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 200 }} notMerge />
    </div>
  );
}
