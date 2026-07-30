"use client";

import { useEffect, useCallback, useState } from "react";
import { useDashboardStore } from "@/stores";
import { fetchDashboard } from "@/api/endpoints";
import { MOCK_DASHBOARD } from "@/api/mock-data";
import { usePolling } from "@/hooks/use-polling";
import LastUpdatedIndicator from "@/components/common/last-updated-indicator";
import MetricCardItem from "@/components/features/dashboard/metric-card";
import TrendChart from "@/components/features/dashboard/trend-chart";
import SalesRanking from "@/components/features/dashboard/sales-ranking";
import OverdueFollowups from "@/components/features/dashboard/overdue-followups";
import SubmissionStatus from "@/components/features/dashboard/submission-status";
import SalesComparison from "@/components/features/dashboard/sales-comparison";
import FunnelChart from "@/components/features/dashboard/funnel-chart";

const periods = [
  { key: "today", label: "今天" },
  { key: "week", label: "本周" },
  { key: "month", label: "本月" },
];

export default function DashboardPage() {
  const { data, period, loading, setData, setPeriod, setLoading } = useDashboardStore();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchDashboard(period);
      setData(result);
    } catch (err) {
      console.warn("API unreachable, using mock data:", (err as Error).message);
      setData(MOCK_DASHBOARD);
    } finally {
      setLoading(false);
    }
  }, [period, setData, setLoading]);

  useEffect(() => {
    load();
  }, [load]);

  const { refresh, lastUpdated } = usePolling(load, { intervalMs: 30000, enabled: true });

  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">首页看板</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {new Date().toLocaleDateString("zh-CN", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "long",
            })}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <LastUpdatedIndicator lastUpdated={lastUpdated} loading={loading} onRefresh={refresh} />
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            {periods.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  period === p.key
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-4 gap-6 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-16 mb-3" />
              <div className="h-8 bg-gray-100 rounded w-24 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-20" />
            </div>
          ))}
        </div>
      ) : data ? (
        <>
          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {data.metrics.map((m) => (
              <MetricCardItem key={m.label} {...m} />
            ))}
          </div>

          {/* Row 1: Trend Chart + Sales Ranking */}
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 mb-6">
            <TrendChart data={data.trend} />
            <SalesRanking data={data.ranking} />
          </div>

          {/* Row 2: Funnel + Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <FunnelChart data={data.trend} />
            <SalesComparison data={data.ranking} />
          </div>

          {/* Row 3: Overdue + Submission */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6">
            <OverdueFollowups data={data.overdue_followups} />
            <SubmissionStatus
              submitted={data.submission_status.submitted}
              total={data.submission_status.total}
            />
          </div>
        </>
      ) : (
        <div className="text-center py-20 text-gray-400">加载失败，请刷新重试</div>
      )}
    </div>
  );
}
