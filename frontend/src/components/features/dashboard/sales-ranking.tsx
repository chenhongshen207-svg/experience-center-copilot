"use client";

import type { SalesRank } from "@/types";
import { cn } from "@/lib/utils";

const rankColors: Record<number, string> = {
  1: "text-amber-500",
  2: "text-gray-400",
  3: "text-orange-400",
};

export default function SalesRanking({ data }: { data: SalesRank[] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">今日销售排名 TOP 5</h3>
      {data.length === 0 ? (
        <div className="text-center py-8 text-gray-400 text-sm">暂无数据</div>
      ) : (
        <div className="space-y-0">
          {data.map((item, idx) => (
            <div
              key={item.user_id}
              className="flex items-center gap-3 h-[44px] px-1 rounded-lg hover:bg-gray-50 transition-colors group cursor-pointer"
            >
              <span
                className={cn(
                  "w-6 text-center text-sm font-bold tabular-nums",
                  rankColors[item.rank] || "text-gray-400"
                )}
              >
                {item.rank}
              </span>
              <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[11px] font-semibold text-gray-500">
                {item.name.charAt(0)}
              </div>
              <span className="flex-1 text-sm text-gray-700">{item.name}</span>
              <span className="text-sm text-gray-500 tabular-nums">
                {item.orders}单 · {item.deliveries}交付
              </span>
              <span className="w-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">
                →
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
