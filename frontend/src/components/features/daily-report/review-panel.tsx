"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { DailyReportItem } from "@/api/daily-reports";

interface Props {
  report: DailyReportItem | null;
  open: boolean;
  loading: boolean;
  onClose: () => void;
  onReview: (reportId: number, action: "approved" | "rejected", note: string) => void;
}

export default function ReviewPanel({ report, open, loading, onClose, onReview }: Props) {
  const [reviewNote, setReviewNote] = useState("");

  if (!open || !report) return null;

  const handleAction = (action: "approved" | "rejected") => {
    onReview(report.id, action, reviewNote);
    setReviewNote("");
  };

  return (
    <>
      {/* backdrop */}
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />

      <div className="fixed top-0 right-0 z-50 h-full w-[480px] bg-white shadow-2xl animate-slide-in-right">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
            <div>
              <h3 className="text-base font-semibold text-gray-900">日报审核</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {report.user_name} · {report.report_date}
              </p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto px-6 py-5">
            {/* Data grid */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              {[
                { label: "进店", value: report.store_visits },
                { label: "试驾", value: report.test_drives },
                { label: "订单", value: report.orders_count },
                { label: "交付", value: report.deliveries },
              ].map((d) => (
                <div key={d.label} className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs text-gray-400 mb-1">{d.label}</p>
                  <p className="text-2xl font-semibold text-gray-900">{d.value}</p>
                </div>
              ))}
            </div>

            {/* Computed metrics */}
            <div className="flex gap-4 mb-5">
              <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-[11px] text-blue-500">试驾转化率</p>
                <p className="text-lg font-semibold text-blue-700">
                  {report.test_drive_cvr ? (report.test_drive_cvr * 100).toFixed(1) + "%" : "-"}
                </p>
              </div>
              <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-[11px] text-blue-500">进店试驾率</p>
                <p className="text-lg font-semibold text-blue-700">
                  {report.visit_to_drive_cvr ? (report.visit_to_drive_cvr * 100).toFixed(1) + "%" : "-"}
                </p>
              </div>
            </div>

            {/* Anomaly warning */}
            {report.is_anomaly && (
              <div className="mb-5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
                异常提示：{report.anomaly_reason}
              </div>
            )}

            {/* Notes */}
            {report.notes && (
              <div className="mb-5">
                <p className="text-xs text-gray-400 mb-1">销售备注</p>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{report.notes}</p>
              </div>
            )}

            {/* Review note input */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">审核备注</label>
              <textarea
                rows={3}
                maxLength={500}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="通过/驳回原因..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400 resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="shrink-0 px-6 py-4 border-t border-gray-100 flex gap-3">
            <button
              onClick={() => handleAction("rejected")}
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg text-sm font-medium border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              驳回
            </button>
            <button
              onClick={() => handleAction("approved")}
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition-colors disabled:opacity-50"
            >
              {loading ? "处理中..." : "通过"}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in-right { animation: slideInRight 0.25s ease-out; }
      `}</style>
    </>
  );
}
