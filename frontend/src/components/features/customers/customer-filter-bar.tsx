"use client";

import { useCustomerStore } from "@/stores/customer-store";
import { Search, FilterX } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "", label: "全部状态" },
  { value: "new_lead", label: "新线索" },
  { value: "contacted", label: "已联系" },
  { value: "interested", label: "有需求" },
  { value: "test_drive_booked", label: "已约试驾" },
  { value: "test_driven", label: "已试驾" },
  { value: "ordered", label: "已下订" },
  { value: "delivered", label: "已交付" },
  { value: "lost", label: "已战败" },
];

const LEVEL_OPTIONS = [
  { value: "", label: "全部等级" },
  { value: "A", label: "A 级" },
  { value: "B", label: "B 级" },
  { value: "C", label: "C 级" },
  { value: "D", label: "D 级" },
];

const SOURCE_OPTIONS = [
  { value: "", label: "全部来源" },
  { value: "walk_in", label: "自然到店" },
  { value: "online_leads", label: "线上线索" },
  { value: "referral", label: "转介绍" },
  { value: "event", label: "市场活动" },
  { value: "phone", label: "电话呼入" },
];

interface Props {
  onCreate: () => void;
}

export default function CustomerFilterBar({ onCreate }: Props) {
  const { filters, setFilters } = useCustomerStore();

  const hasFilter = filters.search || filters.status || filters.level || filters.source;

  const clearAll = () => {
    setFilters({ search: "", status: "", level: "", source: "" });
  };

  return (
    <div className="flex items-center gap-3 mb-4 flex-wrap">
      <div className="relative flex-1 min-w-[200px] max-w-xs">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="搜索姓名 / 手机号…"
          value={filters.search}
          onChange={(e) => setFilters({ search: e.target.value })}
          className="w-full h-9 pl-9 pr-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
        />
      </div>

      <select
        value={filters.status}
        onChange={(e) => setFilters({ status: e.target.value })}
        className="h-9 px-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        value={filters.level}
        onChange={(e) => setFilters({ level: e.target.value })}
        className="h-9 px-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
      >
        {LEVEL_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        value={filters.source}
        onChange={(e) => setFilters({ source: e.target.value })}
        className="h-9 px-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
      >
        {SOURCE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      {hasFilter && (
        <button
          onClick={clearAll}
          className="flex items-center gap-1 h-9 px-3 rounded-lg text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <FilterX size={14} />
          清除
        </button>
      )}

      <div className="flex-1" />

      <button
        onClick={onCreate}
        className="h-9 px-4 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 transition-colors"
      >
        + 新建客户
      </button>
    </div>
  );
}
