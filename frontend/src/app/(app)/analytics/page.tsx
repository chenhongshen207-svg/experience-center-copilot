"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchFunnel,
  fetchChannel,
  fetchComparison,
  fetchWeeklyTrend,
  fetchKpiProgress,
  fetchCvrTrend,
} from "@/api/analytics";
import { MOCK_ANALYTICS } from "@/api/mock-analytics";
import { usePolling } from "@/hooks/use-polling";
import LastUpdatedIndicator from "@/components/common/last-updated-indicator";
import FunnelChart from "@/components/features/analytics/funnel-chart";
import ChannelDonut from "@/components/features/analytics/channel-donut";
import ComparisonChart from "@/components/features/analytics/comparison-chart";
import WeeklyTrendChart from "@/components/features/analytics/weekly-trend-chart";
import KpiProgressCards from "@/components/features/analytics/kpi-progress-cards";
import CvrTrendChart from "@/components/features/analytics/cvr-trend-chart";

type Period = "this_month" | "last_month" | "last_week";

const PERIOD_LABELS: Record<Period, string> = {
  this_month: "本月",
  last_month: "上月",
  last_week: "上周",
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>("this_month");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<typeof MOCK_ANALYTICS | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [funnel, channel, comparison, weekly, kpi, cvr] = await Promise.all([
        fetchFunnel(),
        fetchChannel(),
        fetchComparison(),
        fetchWeeklyTrend(8),
        fetchKpiProgress(),
        fetchCvrTrend(12),
      ]);
      setData({ funnel, channel, comparison, weekly_trend: weekly, kpi_progress: kpi, cvr_trend: cvr });
    } catch {
      console.warn("API unreachable, using mock data");
      setData(MOCK_ANALYTICS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { refresh, lastUpdated } = usePolling(load, { intervalMs: 30000, enabled: true });

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-gray-100 rounded w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-[400px] bg-gray-100 rounded-2xl" />
          <div className="h-[400px] bg-gray-100 rounded-2xl" />
        </div>
        <div className="h-[400px] bg-gray-100 rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-[350px] bg-gray-100 rounded-2xl" />
          <div className="h-[350px] bg-gray-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">销售分析</h1>
          <p className="text-sm text-gray-400 mt-0.5">转化漏斗、渠道来源、业绩对比、趋势洞察</p>
        </div>
        <div className="flex items-center gap-4">
          <LastUpdatedIndicator lastUpdated={lastUpdated} loading={loading} onRefresh={refresh} />
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          {(Object.entries(PERIOD_LABELS) as [Period, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setPeriod(key)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                period === key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        </div>
      </div>

      {data && (
        <div className="space-y-6">
          {/* Row 1: Funnel + Channel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FunnelChart data={data.funnel} />
            <ChannelDonut data={data.channel} />
          </div>

          {/* Row 2: Sales Comparison */}
          <ComparisonChart data={data.comparison} />

          {/* Row 3: Weekly Trend */}
          <WeeklyTrendChart data={data.weekly_trend} />

          {/* Row 4: KPI + CVR Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <KpiProgressCards data={data.kpi_progress} />
            <CvrTrendChart data={data.cvr_trend} />
          </div>
        </div>
      )}
    </div>
  );
}
