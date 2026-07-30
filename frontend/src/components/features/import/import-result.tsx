"use client";

import { CheckCircle, XCircle, AlertTriangle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImportResult } from "@/api/imports";

interface Props {
  result: ImportResult;
  onReset: () => void;
}

export default function ImportResult({ result, onReset }: Props) {
  const { inserted, skipped, errors, message } = result;
  const hasErrors = errors.length > 0;

  return (
    <div className="space-y-5">
      {/* Result icon + message */}
      <div className={cn(
        "rounded-2xl p-6 text-center",
        hasErrors ? "bg-amber-50 border border-amber-200" : "bg-emerald-50 border border-emerald-200",
      )}>
        {hasErrors ? (
          <AlertTriangle size={40} className="mx-auto text-amber-500 mb-3" />
        ) : (
          <CheckCircle size={40} className="mx-auto text-emerald-500 mb-3" />
        )}
        <p className="text-lg font-semibold text-gray-900 mb-1">
          {hasErrors ? "导入完成（部分成功）" : "导入成功"}
        </p>
        <p className="text-sm text-gray-500">{message}</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-emerald-50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{inserted}</p>
          <p className="text-xs text-emerald-500 mt-1">成功导入</p>
        </div>
        <div className="bg-gray-100 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-gray-500">{skipped}</p>
          <p className="text-xs text-gray-400 mt-1">已跳过</p>
        </div>
        <div className={cn(
          "rounded-xl p-4 text-center",
          errors.length > 0 ? "bg-red-50" : "bg-gray-50",
        )}>
          <p className={cn("text-2xl font-bold", errors.length > 0 ? "text-red-500" : "text-gray-400")}>
            {errors.length}
          </p>
          <p className={cn("text-xs mt-1", errors.length > 0 ? "text-red-400" : "text-gray-400")}>错误行</p>
        </div>
      </div>

      {/* Error details */}
      {hasErrors && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2">
          <p className="text-sm font-medium text-red-700 flex items-center gap-1.5">
            <XCircle size={14} /> 错误详情
          </p>
          {errors.slice(0, 10).map((e) => (
            <div key={e.row} className="text-xs text-red-700 ml-2">
              <span className="font-medium">第 {e.row} 行：</span>
              {e.errors.join("；")}
            </div>
          ))}
          {errors.length > 10 && (
            <p className="text-xs text-red-400">... 还有 {errors.length - 10} 行错误</p>
          )}
        </div>
      )}

      {/* Reset button */}
      <div className="flex justify-center">
        <button
          onClick={onReset}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <RotateCcw size={14} />
          继续导入
        </button>
      </div>
    </div>
  );
}
