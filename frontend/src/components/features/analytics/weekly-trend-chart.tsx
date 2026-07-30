"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

interface WeekPoint {
  week_start: string;
  week_end: string;
  store_visits: number;
  test_drives: number;
  orders: number;
  deliveries: number;
  test_drive_cvr: number;
}

interface Props {
  data: { weeks: WeekPoint[] };
}

export default function WeeklyTrendChart({ data }: Props) {
  const labels = data.weeks.map((w) => w.week_start.slice(5) + "~" + w.week_end.slice(5));

  const option: Record<string, unknown> = {
    tooltip: { trigger: "axis" },
    legend: {
      data: ["进店", "试驾", "订单", "交付", "试驾转化率"],
      bottom: 0,
      textStyle: { fontSize: 11, color: "#6B7280" },
    },
    grid: { left: 50, right: 50, top: 10, bottom: 40 },
    xAxis: {
      type: "category",
      data: labels,
      axisLabel: { fontSize: 10, color: "#9CA3AF" },
    },
    yAxis: [
      {
        type: "value",
        name: "数量",
        axisLabel: { fontSize: 11, color: "#9CA3AF" },
        splitLine: { lineStyle: { color: "#F3F4F6" } },
      },
      {
        type: "value",
        name: "转化率",
        min: 0,
        max: 0.5,
        axisLabel: { fontSize: 11, color: "#9CA3AF", formatter: (v: number) => (v * 100).toFixed(0) + "%" },
      },
    ],
    series: [
      {
        name: "进店",
        type: "bar",
        data: data.weeks.map((w) => w.store_visits),
        itemStyle: { color: "#93C5FD", borderRadius: [4, 4, 0, 0] },
        barWidth: "40%",
        barGap: "5%",
      },
      {
        name: "试驾",
        type: "bar",
        data: data.weeks.map((w) => w.test_drives),
        itemStyle: { color: "#60A5FA", borderRadius: [4, 4, 0, 0] },
      },
      {
        name: "订单",
        type: "bar",
        data: data.weeks.map((w) => w.orders),
        itemStyle: { color: "#3B82F6", borderRadius: [4, 4, 0, 0] },
      },
      {
        name: "交付",
        type: "bar",
        data: data.weeks.map((w) => w.deliveries),
        itemStyle: { color: "#1D4ED8", borderRadius: [4, 4, 0, 0] },
      },
      {
        name: "试驾转化率",
        type: "line",
        yAxisIndex: 1,
        data: data.weeks.map((w) => w.test_drive_cvr),
        lineStyle: { color: "#10B981", width: 2, type: "dashed" },
        itemStyle: { color: "#10B981" },
        symbol: "circle",
        symbolSize: 6,
      },
    ],
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-gray-900">周度趋势</h3>
        <p className="text-xs text-gray-400 mt-0.5">近 {data.weeks.length} 周各指标变化趋势</p>
      </div>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 320 }} notMerge />
    </div>
  );
}
