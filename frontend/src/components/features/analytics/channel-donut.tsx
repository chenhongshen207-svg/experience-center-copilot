"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { PieChart } from "echarts/charts";
import { TooltipComponent, LegendComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer]);

interface ChannelItem {
  source: string;
  label: string;
  total_customers: number;
  percentage: number;
  test_driven: number;
  ordered: number;
  test_drive_rate: number;
  order_rate: number;
}

interface Props {
  data: { channels: ChannelItem[] };
}

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#9CA3AF"];

export default function ChannelDonut({ data }: Props) {
  const total = data.channels.reduce((s, c) => s + c.total_customers, 0);

  const option: Record<string, unknown> = {
    tooltip: {
      trigger: "item",
      formatter: (params: { name: string; value: number; percent: number }) =>
        `${params.name}<br/>客户数：<b>${params.value}</b> (${params.percent}%)`,
    },
    legend: {
      bottom: 0,
      textStyle: { fontSize: 11, color: "#6B7280" },
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 16,
    },
    series: [
      {
        type: "pie",
        radius: ["62%", "85%"],
        center: ["50%", "48%"],
        avoidLabelOverlap: false,
        itemStyle: { borderColor: "#fff", borderWidth: 2 },
        label: { show: false },
        emphasis: {
          scaleSize: 8,
        },
        data: data.channels.map((c, i) => ({
          value: c.total_customers,
          name: c.label,
          itemStyle: { color: COLORS[i] },
        })),
      },
    ],
    graphic: [
      {
        type: "text",
        left: "center",
        top: "42%",
        style: {
          text: total.toString(),
          textAlign: "center",
          fill: "#111827",
          fontSize: 22,
          fontWeight: "bold",
        },
      },
      {
        type: "text",
        left: "center",
        top: "52%",
        style: {
          text: "总客户数",
          textAlign: "center",
          fill: "#9CA3AF",
          fontSize: 12,
        },
      },
    ],
  };

  // Table summary
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-gray-900">渠道来源分析</h3>
        <p className="text-xs text-gray-400 mt-0.5">各渠道客户数、试驾率与订单率</p>
      </div>
      <div className="flex items-start gap-6">
        <div style={{ width: 220, height: 220 }}>
          <ReactEChartsCore echarts={echarts} option={option} style={{ height: "100%" }} notMerge />
        </div>
        <div className="flex-1 min-w-0">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-1.5 font-medium">渠道</th>
                <th className="text-right py-1.5 font-medium">客户</th>
                <th className="text-right py-1.5 font-medium">试驾率</th>
                <th className="text-right py-1.5 font-medium">订单率</th>
              </tr>
            </thead>
            <tbody>
              {data.channels.map((c, i) => (
                <tr key={c.source} className="border-b border-gray-50">
                  <td className="py-2 text-gray-700">
                    <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: COLORS[i] }} />
                    {c.label}
                  </td>
                  <td className="py-2 text-right text-gray-900 font-medium">{c.total_customers}</td>
                  <td className="py-2 text-right text-gray-600">{(c.test_drive_rate * 100).toFixed(1)}%</td>
                  <td className="py-2 text-right text-gray-600">{(c.order_rate * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
