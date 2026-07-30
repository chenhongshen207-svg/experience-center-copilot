"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([BarChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

interface SalesPerson {
  user_id: number;
  name: string;
  store_visits: number;
  test_drives: number;
  orders: number;
  deliveries: number;
  test_drive_cvr: number;
  visit_to_drive_cvr: number;
}

interface Props {
  data: {
    period: { start: string; end: string };
    sales: SalesPerson[];
    averages: Record<string, number>;
  };
}

const SERIES = [
  { key: "store_visits", label: "进店", color: "#93C5FD" },
  { key: "test_drives", label: "试驾", color: "#60A5FA" },
  { key: "orders", label: "订单", color: "#3B82F6" },
  { key: "deliveries", label: "交付", color: "#1D4ED8" },
];

export default function ComparisonChart({ data }: Props) {
  const names = data.sales.map((s) => s.name);

  const option: Record<string, unknown> = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
    },
    legend: {
      data: SERIES.map((s) => s.label),
      bottom: 0,
      textStyle: { fontSize: 11, color: "#6B7280" },
    },
    grid: { left: 40, right: 20, top: 10, bottom: 40 },
    xAxis: {
      type: "category",
      data: names,
      axisLabel: { fontSize: 11, color: "#374151" },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      axisLabel: { fontSize: 11, color: "#9CA3AF" },
      splitLine: { lineStyle: { color: "#F3F4F6" } },
    },
    series: SERIES.map((s) => ({
      name: s.label,
      type: "bar",
      data: data.sales.map((person) => (person as unknown as Record<string, number>)[s.key]),
      itemStyle: {
        color: s.color,
        borderRadius: [4, 4, 0, 0],
      },
      barWidth: "50%",
      barGap: "10%",
    })),
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">销售顾问业绩对比</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {data.period.start} ~ {data.period.end}
          </p>
        </div>
        <div className="flex gap-4 text-xs">
          <span className="text-gray-400">
            人均订单 <span className="text-gray-700 font-medium">{data.averages.orders}</span>
          </span>
          <span className="text-gray-400">
            人均试驾转化 <span className="text-gray-700 font-medium">{(data.averages.test_drive_cvr * 100).toFixed(1)}%</span>
          </span>
        </div>
      </div>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 320 }} notMerge />
    </div>
  );
}
