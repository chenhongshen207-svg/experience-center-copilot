"use client";

import type { OverdueFollowup } from "@/types";
import { cn } from "@/lib/utils";

export default function OverdueFollowups({ data }: { data: OverdueFollowup[] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">待跟进客户（逾期）</h3>
        <a href="/customers" className="text-xs text-blue-500 hover:text-blue-600 font-medium">
          查看全部 →
        </a>
      </div>
      {data.length === 0 ? (
        <div className="text-center py-8 text-gray-400 text-sm">无逾期客户</div>
      ) : (
        <div className="space-y-0.5">
          {data.map((item) => {
            const isSevere = item.overdue_days >= 3;
            return (
              <div
                key={item.customer_id}
                className={cn(
                  "flex items-center gap-3 h-[42px] px-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer border-l-[3px]",
                  isSevere ? "border-l-red-500" : "border-l-amber-400"
                )}
              >
                <span className={cn("text-sm font-medium", isSevere ? "text-red-600" : "text-amber-600")}>
                  ⚠
                </span>
                <span className="flex-1 text-sm text-gray-700">
                  {item.name}
                  <span className="text-gray-400 ml-2">{item.level}级</span>
                </span>
                <span className={cn("text-xs font-medium", isSevere ? "text-red-500" : "text-amber-500")}>
                  逾期{item.overdue_days}天
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
