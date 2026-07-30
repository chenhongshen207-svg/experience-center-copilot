"use client";

import type { MonthlyStats } from "@/api/daily-reports";

interface Props {
  stats: MonthlyStats | null;
  loading: boolean;
}

export default function MonthlyStatsBar({ stats, loading }: Props) {
  if (loading) {
    return (
      <div className="animate-pulse grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-gray-100 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { label: "提交率", value: `${(stats.submission_rate * 100).toFixed(0)}%`, sub: `${stats.reported_days}/${stats.total_days} 天`, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "累计进店", value: stats.total_visits.toLocaleString(), sub: null, color: "text-gray-800", bg: "bg-gray-50" },
    { label: "累计订单", value: stats.total_orders.toLocaleString(), sub: null, color: "text-gray-800", bg: "bg-gray-50" },
    { label: "平均转化率", value: `${(stats.avg_cvr * 100).toFixed(1)}%`, sub: `${stats.approved_days} 天已审核`, color: "text-emerald-600", bg: "bg-emerald-50" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className={`${c.bg} rounded-2xl p-4`}>
          <p className="text-xs text-gray-400 mb-1">{c.label}</p>
          <p className={`text-xl font-semibold ${c.color}`}>{c.value}</p>
          {c.sub && <p className="text-[11px] text-gray-400 mt-0.5">{c.sub}</p>}
        </div>
      ))}
    </div>
  );
}
