"use client";

import { cn } from "@/lib/utils";
import type { DailyReportItem } from "@/api/daily-reports";

interface Props {
  items: DailyReportItem[];
  loading: boolean;
  role: string;
  currentUserId: number;
  onSelect: (id: number) => void;
  selectedId: number | null;
  onReview?: (report: DailyReportItem) => void;
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  submitted: { label: "待审核", cls: "bg-blue-50 text-blue-600" },
  reviewed: { label: "已审核", cls: "bg-emerald-50 text-emerald-600" },
  rejected: { label: "已驳回", cls: "bg-red-50 text-red-600" },
  locked: { label: "已锁定", cls: "bg-gray-100 text-gray-500" },
};

export default function ReportTable({ items, loading, role, currentUserId, onSelect, selectedId, onReview }: Props) {
  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-gray-100 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
        <p className="text-gray-400 text-sm">暂无日报记录</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400">日期</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400">提交人</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-gray-400">进店</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-gray-400">试驾</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-gray-400">订单</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-gray-400">交付</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-gray-400">试驾CVR</th>
              <th className="text-center px-5 py-3 text-xs font-medium text-gray-400">状态</th>
              <th className="text-center px-5 py-3 text-xs font-medium text-gray-400">操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const isSelected = selectedId === r.id;
              const isOwner = r.user_id === currentUserId;
              const canReview = role !== "sales" && r.status === "submitted";

              return (
                <tr
                  key={r.id}
                  className={cn(
                    "border-b border-gray-50 hover:bg-gray-50/50 transition-colors cursor-pointer",
                    isSelected && "bg-blue-50/50",
                    r.is_anomaly && "border-l-2 border-l-amber-400",
                  )}
                  onClick={() => onSelect(r.id)}
                >
                  <td className="px-5 py-3 text-gray-900 font-medium">{r.report_date}</td>
                  <td className="px-5 py-3 text-gray-600">{r.user_name}</td>
                  <td className="px-5 py-3 text-right text-gray-900">{r.store_visits}</td>
                  <td className="px-5 py-3 text-right text-gray-900">{r.test_drives}</td>
                  <td className="px-5 py-3 text-right text-gray-900">{r.orders_count}</td>
                  <td className="px-5 py-3 text-right text-gray-900">{r.deliveries}</td>
                  <td className="px-5 py-3 text-right text-gray-600">
                    {r.test_drive_cvr ? (r.test_drive_cvr * 100).toFixed(1) + "%" : "-"}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_MAP[r.status]?.cls)}>
                      {STATUS_MAP[r.status]?.label || r.status}
                    </span>
                    {r.is_anomaly && (
                      <span className="ml-1 text-[10px] px-1 py-0.5 rounded bg-amber-50 text-amber-600 font-medium">
                        异常
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-center">
                    {canReview && onReview && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onReview(r); }}
                        className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium transition-colors"
                      >
                        审核
                      </button>
                    )}
                    {isOwner && r.status === "rejected" && (
                      <span className="text-xs text-gray-400">请修改</span>
                    )}
                    {!canReview && !isOwner && (
                      <span className="text-xs text-gray-300">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
