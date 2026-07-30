"use client";

import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { PieChart } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([PieChart, TooltipComponent, CanvasRenderer]);

export default function SubmissionStatus({ submitted, total }: { submitted: number; total: number }) {
  const remaining = Math.max(0, total - submitted);
  const pct = total > 0 ? Math.round((submitted / total) * 100) : 0;

  const option: Record<string, unknown> = {
    tooltip: { show: false },
    series: [
      {
        type: "pie",
        radius: ["65%", "82%"],
        center: ["50%", "50%"],
        labelLine: { show: false },
        label: { show: false },
        emphasis: { scaleSize: 6 },
        data: [
          { value: submitted, itemStyle: { color: "#3B82F6", borderRadius: 4 } },
          { value: remaining || 0.01, itemStyle: { color: "#E5E7EB", borderRadius: 0 } },
        ],
      },
    ],
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">今日填报状态</h3>
      <div className="flex items-center gap-4">
        <div className="relative w-20 h-20 flex-shrink-0">
          <ReactEChartsCore echarts={echarts} option={option} style={{ height: 80, width: 80 }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-base font-bold text-gray-900">{pct}%</span>
          </div>
        </div>
        <div>
          <p className="text-sm text-gray-700">
            已填报 <span className="font-semibold text-blue-600">{submitted}</span>/{total}
          </p>
          {remaining > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {remaining} 人未填报
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
