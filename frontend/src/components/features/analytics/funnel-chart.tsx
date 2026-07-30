"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart, PieChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([BarChart, PieChart, LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

interface FunnelStage {
  stage: string;
  label: string;
  count: number;
  rate: number | null;
}

interface Props {
  data: {
    period: { start: string; end: string };
    stages: FunnelStage[];
    overall_conversion: number;
  };
}

export default function FunnelChart({ data }: Props) {
  const labels = data.stages.map((s) => s.label);
  const values = data.stages.map((s) => s.count);
  const maxVal = Math.max(...values);

  const option: Record<string, unknown> = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params: { name: string; value: number; dataIndex: number }[]) => {
        const p = params[0];
        const stage = data.stages[p.dataIndex];
        const rateStr = stage.rate ? `<br/>转化率：${(stage.rate * 100).toFixed(1)}%` : "";
        return `${p.name}<br/>数量：<b>${p.value}</b>${rateStr}`;
      },
    },
    grid: { left: 80, right: 40, top: 20, bottom: 30 },
    xAxis: {
      type: "value",
      max: maxVal * 1.2,
      axisLabel: { fontSize: 11, color: "#9CA3AF" },
      splitLine: { lineStyle: { color: "#F3F4F6" } },
    },
    yAxis: {
      type: "category",
      data: labels,
      axisLabel: { fontSize: 12, color: "#374151", fontWeight: 500 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    series: [
      {
        type: "bar",
        data: values.map((v, i) => ({
          value: v,
          itemStyle: {
            color: ["#BFDBFE", "#93C5FD", "#60A5FA", "#3B82F6"][i] || "#3B82F6",
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barWidth: 32,
        label: {
          show: true,
          position: "right",
          fontSize: 12,
          fontWeight: 600,
          color: "#374151",
          formatter: "{c}",
        },
      },
    ],
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-gray-900">转化漏斗</h3>
        <p className="text-xs text-gray-400 mt-0.5">
          {data.period.start} ~ {data.period.end} · 总转化率 {(data.overall_conversion * 100).toFixed(1)}%
        </p>
      </div>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height: 280 }} notMerge />
    </div>
  );
}
