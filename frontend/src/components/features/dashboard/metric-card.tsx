"use client";

import { cn } from "@/lib/utils";
import { formatNumber, formatPercent } from "@/lib/utils";
import type { MetricCard as MetricCardType } from "@/types";
import { Store, Car, ShoppingCart, Truck } from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  "进店量": Store,
  "试驾量": Car,
  "订单量": ShoppingCart,
  "交付量": Truck,
};

const colorMap: Record<string, string> = {
  "进店量": "text-blue-500 bg-blue-50",
  "试驾量": "text-sky-500 bg-sky-50",
  "订单量": "text-violet-500 bg-violet-50",
  "交付量": "text-emerald-500 bg-emerald-50",
};

export default function MetricCardItem({ label, value, change, change_label, trend }: MetricCardType) {
  const Icon = iconMap[label] || Store;
  const colorClass = colorMap[label] || "text-blue-500 bg-blue-50";

  const trendColor =
    trend === "up" ? "text-emerald-600" : trend === "down" ? "text-red-500" : "text-gray-400";
  const trendArrow = trend === "up" ? "↑" : trend === "down" ? "↓" : "→";

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 cursor-pointer min-w-[220px]">
      <div className="flex items-center gap-3 mb-4">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", colorClass)}>
          <Icon size={20} />
        </div>
        <span className="text-sm text-gray-500 font-medium">{label}</span>
      </div>
      <div className="text-[30px] font-bold text-gray-900 tabular-nums mb-2">
        {formatNumber(value)}
      </div>
      <div className={cn("text-[13px] font-medium", trendColor)}>
        {trendArrow} {formatPercent(change)} <span className="text-gray-400 font-normal">{change_label}</span>
      </div>
    </div>
  );
}
