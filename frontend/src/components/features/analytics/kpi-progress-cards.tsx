"use client";

import { cn } from "@/lib/utils";

interface KpiTarget {
  metric: string;
  label: string;
  target: number;
  actual: number;
  pct: number;
  on_track: boolean;
}

interface Props {
  data: {
    period: string;
    days_elapsed: number;
    days_total: number;
    progress_pct: number;
    targets: KpiTarget[];
  };
}

export default function KpiProgressCards({ data }: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">KPI 达成进度</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {data.period} · 已过 {data.days_elapsed}/{data.days_total} 天 ({(data.progress_pct * 100).toFixed(0)}%)
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {data.targets.map((t) => {
          const isCvr = t.metric === "test_drive_cvr";
          const actualDisplay = isCvr ? (t.actual as number * 100).toFixed(1) + "%" : t.actual.toString();
          const targetDisplay = isCvr ? ((t.target as number) * 100).toFixed(0) + "%" : t.target.toString();

          return (
            <div key={t.metric}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">{t.label}</span>
                  <span className={cn(
                    "text-xs px-1.5 py-0.5 rounded-full font-medium",
                    t.on_track ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600",
                  )}>
                    {t.on_track ? "正常" : "落后"}
                  </span>
                </div>
                <span className="text-sm text-gray-500">
                  <span className="font-semibold text-gray-900">{actualDisplay}</span>
                  <span className="text-gray-400"> / {targetDisplay}</span>
                </span>
              </div>

              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    t.on_track ? "bg-emerald-400" : "bg-amber-400",
                  )}
                  style={{ width: `${Math.min(t.pct * 100, 100)}%` }}
                />
              </div>

              <p className="text-[11px] text-gray-400 mt-1">
                达成率 {(t.pct * 100).toFixed(1)}%
                {!t.on_track && (
                  <span className="text-amber-500 ml-2">
                    落后 {(data.progress_pct * 100 - t.pct * 100).toFixed(1)} pp
                  </span>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
