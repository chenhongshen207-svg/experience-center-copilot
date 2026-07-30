"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer]);

interface CvrPoint {
  week_start: string;
  test_drive_cvr: number;
  test_drives: number;
  orders: number;
}

interface Props {
  data: {
    series: CvrPoint[];
    avg_cvr: number;
    trend: string;
  };
}

export default function CvrTrendChart({ data }: Props) {
  const labels = data.series.map((s) => s.week_start.slice(5));
  const cvrValues = data.series.map((s) => s.test_drive_cvr);
  const targetLine = 0.30;

  const option: Record<string, unknown> = {
    tooltip: {
      trigger: "axis",
      formatter: (params: { data: number; axisValue: string }[]) => {
        const v = params[0].data;
        return `${params[0].axisValue}<br/>转化率：<b>${(v * 100).toFixed(1)}%</b>`;
      },
    },
    grid: { left: 50, right: 20, top: 10, bottom: 30 },
    xAxis: {
      type: "category",
      data: labels,
      axisLabel: { fontSize: 10, color: "#9CA3AF" },
    },
    yAxis: {
      type: "value",
      min: 0.15,
      max: 0.45,
      axisLabel: { fontSize: 11, color: "#9CA3AF", formatter: (v: number) => (v * 100).toFixed(0) + "%" },
      splitLine: { lineStyle: { color: "#F3F4F6" } },
    },
    series: [
      {
        type: "line",
        data: cvrValues,
        lineStyle: { color: "#3B82F6", width: 3 },
        itemStyle: { color: "#3B82F6" },
        symbol: "circle",
        symbolSize: 6,
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(59,130,246,0.12)" },
            { offset: 1, color: "rgba(59,130,246,0.0)" },
          ]),
        },
        markLine: {
          silent: true,
          data: [{ yAxis: targetLine, label: { formatter: "目标 30%", fontSize: 10, color: "#F59E0B" } }],
          lineStyle: { color: "#F59E0B", type: "dashed", width: 1.5 },
        },
      },
    ],
  };

  const trendLabel = data.trend === "up" ? "↑ 上升" : data.trend === "down" ? "↓ 下降" : "→ 稳定";
  const trendColor = data.trend === "up" ? "text-emerald-500" : data.trend === "down" ? "text-red-500" : "text-gray-400";

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">试驾转化率趋势</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            近 {data.series.length} 周 · 均值 {(data.avg_cvr * 100).toFixed(1)}%
          </p>
        </div>
        <span className={`text-xs font-medium ${trendColor}`}>{trendLabel}</span>
      </div>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 280 }} notMerge />
    </div>
  );
}
