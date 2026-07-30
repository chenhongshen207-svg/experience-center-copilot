"use client";

import { cn } from "@/lib/utils";
import type { CustomerItem } from "@/stores/customer-store";
import {
  ChevronUp,
  ChevronDown,
  Phone,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  new_lead: { label: "新线索", className: "bg-gray-100 text-gray-600" },
  contacted: { label: "已联系", className: "bg-orange-50 text-orange-600" },
  interested: { label: "有需求", className: "bg-amber-50 text-amber-600" },
  test_drive_booked: { label: "已约试驾", className: "bg-blue-50 text-blue-600" },
  test_driven: { label: "已试驾", className: "bg-indigo-50 text-indigo-600" },
  ordered: { label: "已下订", className: "bg-purple-50 text-purple-600" },
  delivered: { label: "已交付", className: "bg-emerald-50 text-emerald-600" },
  lost: { label: "已战败", className: "bg-red-50 text-red-400" },
};

const LEVEL_COLORS: Record<string, string> = {
  A: "bg-red-500",
  B: "bg-orange-500",
  C: "bg-amber-500",
  D: "bg-gray-400",
};

const SORT_OPTIONS = [
  { key: "created_at_desc", label: "创建时间 ↓" },
  { key: "created_at_asc", label: "创建时间 ↑" },
  { key: "last_followup_desc", label: "最近跟进 ↓" },
  { key: "last_followup_asc", label: "最近跟进 ↑" },
];

interface Props {
  items: CustomerItem[];
  loading: boolean;
  sort: string;
  onSort: (s: string) => void;
  onSelect: (id: number) => void;
}

export default function CustomerTable({ items, loading, sort, onSort, onSelect }: Props) {
  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-4">
          <div className="h-4 bg-gray-100 rounded w-24" />
          <div className="h-4 bg-gray-100 rounded w-32" />
        </div>
        {[...Array(8)].map((_, i) => (
          <div key={i} className="px-6 py-3.5 border-b border-gray-50 animate-pulse flex items-center gap-6">
            <div className="h-4 bg-gray-100 rounded w-16" />
            <div className="h-4 bg-gray-100 rounded w-24" />
            <div className="h-4 bg-gray-100 rounded w-16" />
            <div className="h-4 bg-gray-100 rounded w-20" />
            <div className="h-4 bg-gray-100 rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
      {/* Table Header */}
      <div className="px-6 py-3 border-b border-gray-100 flex items-center text-xs font-medium text-gray-400 uppercase tracking-wider">
        <div className="w-5 h-5 mr-2" />
        <span className="flex-1">客户</span>
        <span className="w-20 text-center">等级</span>
        <span className="w-24 text-center">状态</span>
        <span className="w-20 text-center">来源</span>
        <span className="w-24 text-center">意向车型</span>
        <span className="w-28 text-center">销售顾问</span>
        <div className="w-32 flex items-center justify-end gap-1">
          <span>最近跟进</span>
          <select
            value={sort}
            onChange={(e) => onSort(e.target.value)}
            className="text-[10px] border-0 bg-transparent text-gray-400 cursor-pointer focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>{o.label}</option>
            ))}
          </select>
        </div>
        <span className="w-24 text-right pr-2">操作</span>
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center text-sm text-gray-400">暂无客户数据</div>
      ) : (
        items.map((c) => {
          const st = STATUS_MAP[c.status] || STATUS_MAP.new_lead;
          return (
            <div
              key={c.id}
              className={cn(
                "px-6 py-3.5 border-b border-gray-50 flex items-center hover:bg-gray-50/60 transition-colors cursor-pointer",
                c.is_overdue && "border-l-[3px] border-l-red-400 pl-[21px]"
              )}
              onClick={() => onSelect(c.id)}
            >
              {/* overdue indicator */}
              <div className="w-5 h-5 mr-2 flex items-center justify-center">
                {c.is_overdue && (
                  <AlertCircle size={14} className="text-red-400" />
                )}
              </div>

              {/* Customer name + phone */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{c.name}</p>
                <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                  <Phone size={10} />
                  {c.phone}
                </p>
              </div>

              {/* Level */}
              <div className="w-20 flex justify-center">
                <span
                  className={cn(
                    "w-6 h-6 rounded-full text-[11px] font-semibold text-white flex items-center justify-center",
                    LEVEL_COLORS[c.level] || LEVEL_COLORS.D
                  )}
                >
                  {c.level}
                </span>
              </div>

              {/* Status */}
              <div className="w-24 flex justify-center">
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", st.className)}>
                  {st.label}
                </span>
              </div>

              {/* Source */}
              <span className="w-20 text-center text-xs text-gray-500">
                {c.source === "walk_in" && "自然到店"}
                {c.source === "online_leads" && "线上线索"}
                {c.source === "referral" && "转介绍"}
                {c.source === "event" && "市场活动"}
                {c.source === "phone" && "电话呼入"}
              </span>

              {/* Vehicle */}
              <span className="w-24 text-center text-xs text-gray-600 truncate px-1">
                {c.vehicle_name || "-"}
              </span>

              {/* Sales rep */}
              <span className="w-28 text-center text-xs text-gray-500">
                {c.assigned_name || "未分配"}
              </span>

              {/* Last followup */}
              <span className="w-32 text-center text-xs text-gray-400">
                {c.last_followup_at || "暂无跟进"}
              </span>

              {/* Action */}
              <span className="w-24 text-right text-xs text-blue-500 font-medium flex items-center justify-end gap-1 pr-2">
                查看详情 <ArrowRight size={12} />
              </span>
            </div>
          );
        })
      )}

      {/* Footer */}
      <div className="px-6 py-2.5 text-xs text-gray-400 flex items-center justify-between">
        <span>共 {items.length} 条记录</span>
      </div>
    </div>
  );
}
