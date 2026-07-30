"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { DailyReportItem } from "@/api/daily-reports";

interface FormData {
  report_date: string;
  store_visits: number;
  test_drives: number;
  orders_count: number;
  deliveries: number;
  notes: string;
}

interface Props {
  today: string;
  existing: DailyReportItem | null;
  loading: boolean;
  onSubmit: (data: FormData) => void;
}

export default function ReportForm({ today, existing, loading, onSubmit }: Props) {
  const [form, setForm] = useState<FormData>({
    report_date: today,
    store_visits: 0,
    test_drives: 0,
    orders_count: 0,
    deliveries: 0,
    notes: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  useEffect(() => {
    if (existing) {
      setForm({
        report_date: existing.report_date,
        store_visits: existing.store_visits,
        test_drives: existing.test_drives,
        orders_count: existing.orders_count,
        deliveries: existing.deliveries,
        notes: existing.notes || "",
      });
    } else {
      setForm({
        report_date: today,
        store_visits: 0,
        test_drives: 0,
        orders_count: 0,
        deliveries: 0,
        notes: "",
      });
    }
  }, [existing, today]);

  const set = (k: keyof FormData, v: string | number) =>
    setForm((p) => ({ ...p, [k]: v }));

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (form.store_visits < 0 || form.store_visits > 500) e.store_visits = "0-500";
    if (form.test_drives < 0 || form.test_drives > 200) e.test_drives = "0-200";
    if (form.orders_count < 0 || form.orders_count > 100) e.orders_count = "0-100";
    if (form.deliveries < 0 || form.deliveries > 100) e.deliveries = "0-100";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) onSubmit(form);
  };

  const canEdit = !existing || existing.status === "rejected";
  const isViewOnly = !!(existing && existing.status !== "rejected");
  const statusBadge = existing
    ? { submitted: "待审核", reviewed: "已审核", rejected: "已驳回", locked: "已锁定" }[existing.status]
    : null;

  const fields: { key: keyof FormData; label: string; max: number }[] = [
    { key: "store_visits", label: "今日进店", max: 500 },
    { key: "test_drives", label: "今日试驾", max: 200 },
    { key: "orders_count", label: "今日订单", max: 100 },
    { key: "deliveries", label: "今日交付", max: 100 },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-base font-semibold text-gray-900">
          {existing ? (isViewOnly ? "今日日报详情" : "编辑今日日报") : "提交今日日报"}
        </h3>
        {statusBadge && (
          <span
            className={cn(
              "text-xs px-2.5 py-1 rounded-full font-medium",
              existing!.status === "reviewed" && "bg-emerald-50 text-emerald-600",
              existing!.status === "submitted" && "bg-blue-50 text-blue-600",
              existing!.status === "rejected" && "bg-red-50 text-red-600",
              existing!.status === "locked" && "bg-gray-100 text-gray-500",
            )}
          >
            {statusBadge}
          </span>
        )}
      </div>

      {existing?.is_anomaly && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
          系统检测到异常数据：{existing.anomaly_reason}，请确认数据无误。
        </div>
      )}

      {existing?.review_note && (
        <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-600">
          <span className="font-medium text-gray-700">审核意见：</span>{existing.review_note}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
        {fields.map((f) => (
          <div key={f.key}>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">{f.label}</label>
            <input
              type="number"
              min={0}
              max={f.max}
              disabled={isViewOnly}
              value={form[f.key] || ""}
              onChange={(e) => set(f.key, Number(e.target.value))}
              placeholder="0"
              className={cn(
                "w-full px-3 py-2 border rounded-lg text-sm outline-none transition-colors",
                isViewOnly
                  ? "bg-gray-50 border-gray-100 text-gray-500 cursor-not-allowed"
                  : errors[f.key]
                    ? "border-red-300 focus:border-red-400"
                    : "border-gray-200 focus:border-blue-400",
              )}
            />
            {errors[f.key] && (
              <p className="text-[11px] text-red-500 mt-0.5">请输入 {errors[f.key]}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mb-5">
        <label className="block text-xs font-medium text-gray-500 mb-1.5">备注</label>
        <textarea
          rows={2}
          maxLength={500}
          disabled={isViewOnly}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="工作亮点、困难或客户反馈..."
          className={cn(
            "w-full px-3 py-2 border rounded-lg text-sm outline-none transition-colors resize-none",
            isViewOnly
              ? "bg-gray-50 border-gray-100 text-gray-500 cursor-not-allowed"
              : "border-gray-200 focus:border-blue-400",
          )}
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleSubmit}
          disabled={loading || isViewOnly}
          className={cn(
            "px-6 py-2 rounded-lg text-sm font-medium transition-colors",
            canEdit && !loading
              ? "bg-blue-500 text-white hover:bg-blue-600"
              : "bg-gray-100 text-gray-400 cursor-not-allowed",
          )}
        >
          {loading ? "提交中..." : existing?.status === "rejected" ? "重新提交" : "提交日报"}
        </button>
        {isViewOnly && (
          <span className="text-xs text-gray-400">已提交的日报需等待审核或驳回后方可修改</span>
        )}
      </div>
    </div>
  );
}
