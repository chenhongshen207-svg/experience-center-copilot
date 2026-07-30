"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const MOCK_DRIVES = [
  { id: 1, customer: "张伟", vehicle: "蔚来 ET5", date: "2026-07-30 10:00", sales: "王销售", status: "completed", score: 4 },
  { id: 2, customer: "李娜", vehicle: "蔚来 ES6", date: "2026-07-30 14:00", sales: "赵销售", status: "scheduled", score: null },
  { id: 3, customer: "王强", vehicle: "蔚来 ET7", date: "2026-07-29 15:30", sales: "王销售", status: "completed", score: 5 },
  { id: 4, customer: "赵丽", vehicle: "蔚来 EC6", date: "2026-07-29 11:00", sales: "孙销售", status: "no_show", score: null },
  { id: 5, customer: "刘洋", vehicle: "蔚来 ES8", date: "2026-07-31 09:30", sales: "周销售", status: "scheduled", score: null },
  { id: 6, customer: "陈刚", vehicle: "蔚来 ET5 旅行版", date: "2026-07-31 15:00", sales: "王销售", status: "scheduled", score: null },
];

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  completed: { label: "已完成", cls: "bg-emerald-50 text-emerald-600" },
  scheduled: { label: "已预约", cls: "bg-blue-50 text-blue-600" },
  no_show: { label: "未到店", cls: "bg-red-50 text-red-600" },
  cancelled: { label: "已取消", cls: "bg-gray-100 text-gray-500" },
};

export default function TestDrivesPage() {
  const [filter, setFilter] = useState<string>("all");
  const [drives] = useState(MOCK_DRIVES);

  const filtered = filter === "all" ? drives : drives.filter((d) => d.status === filter);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">试驾管理</h1>
          <p className="text-sm text-gray-400 mt-0.5">试驾预约、记录与客户反馈</p>
        </div>
        <button className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors">
          + 新建试驾
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 mb-5 w-fit">
        {[
          { key: "all", label: "全部" },
          { key: "scheduled", label: "已预约" },
          { key: "completed", label: "已完成" },
          { key: "no_show", label: "未到店" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={cn(
              "px-4 py-1.5 text-sm font-medium rounded-md transition-colors",
              filter === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400">客户</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400">试驾车型</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400">时间</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400">销售顾问</th>
              <th className="text-center px-5 py-3 text-xs font-medium text-gray-400">状态</th>
              <th className="text-center px-5 py-3 text-xs font-medium text-gray-400">评分</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="px-5 py-3 text-gray-900 font-medium">{d.customer}</td>
                <td className="px-5 py-3 text-gray-600">{d.vehicle}</td>
                <td className="px-5 py-3 text-gray-600">{d.date}</td>
                <td className="px-5 py-3 text-gray-600">{d.sales}</td>
                <td className="px-5 py-3 text-center">
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_MAP[d.status]?.cls)}>
                    {STATUS_MAP[d.status]?.label || d.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-center">
                  {d.score ? (
                    <span className="text-amber-500">{'★'.repeat(d.score)}{'☆'.repeat(5 - d.score)}</span>
                  ) : (
                    <span className="text-gray-300">-</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-400">暂无试驾记录</div>
        )}
      </div>
    </div>
  );
}
