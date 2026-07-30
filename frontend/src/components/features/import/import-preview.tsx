"use client";

import { AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImportPreviewData } from "@/api/imports";

interface Props {
  preview: ImportPreviewData;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ImportPreview({ preview, loading, onConfirm, onCancel }: Props) {
  const { headers, preview_rows, total_count, valid_count, error_rows } = preview;
  const errorSet = new Set(error_rows.map((e) => e.row));

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">共 <strong className="text-gray-900">{total_count}</strong> 条</span>
        </div>
        <div className="flex items-center gap-2 text-emerald-600">
          <CheckCircle size={14} />
          <span>有效 <strong>{valid_count}</strong> 条</span>
        </div>
        {error_rows.length > 0 && (
          <div className="flex items-center gap-2 text-amber-600">
            <AlertTriangle size={14} />
            <span>有错误 <strong>{error_rows.length}</strong> 行</span>
          </div>
        )}
      </div>

      {/* Data table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[400px]">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-xs font-medium text-gray-400 w-12">#</th>
                {headers.map((h) => (
                  <th key={h} className="text-left px-3 py-2 text-xs font-medium text-gray-400 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview_rows.map((row, i) => {
                // actual row number from preview (row index in original data, 0-based → row_num = index + 2)
                // We don't have original row_num here, so use the error set with preview offset
                let hasError = false;
                // For mock/API preview rows, the full error_rows may reference original row numbers.
                // In the preview we display idx+2 as the displayed row and check if any error row matches an approximate range.
                // Simplify: mark row with red if errorSet contains idx+2.
                if (errorSet.has(i + 2)) hasError = true;

                return (
                  <tr
                    key={i}
                    className={cn(
                      "border-t border-gray-50",
                      hasError ? "bg-red-50/50 border-l-[3px] border-l-red-400" : "hover:bg-gray-50/50",
                    )}
                  >
                    <td className={cn("px-3 py-2 text-xs", hasError ? "text-red-500 font-medium" : "text-gray-400")}>
                      {i + 2}
                    </td>
                    {row.map((cell, j) => (
                      <td key={j} className="px-3 py-2 text-gray-700 whitespace-nowrap max-w-[200px] truncate">
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Error details */}
      {error_rows.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <p className="text-sm font-medium text-amber-700">以下行存在错误，导入时将被跳过：</p>
          {error_rows.slice(0, 10).map((e) => (
            <div key={e.row} className="text-xs text-amber-700 ml-2">
              <span className="font-medium">第 {e.row} 行：</span>
              {e.errors.join("；")}
            </div>
          ))}
          {error_rows.length > 10 && (
            <p className="text-xs text-amber-500">... 还有 {error_rows.length - 10} 行错误</p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
        >
          取消
        </button>
        <button
          onClick={onConfirm}
          disabled={loading || valid_count === 0}
          className={cn(
            "inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white transition-colors",
            valid_count === 0
              ? "bg-gray-300 cursor-not-allowed"
              : "bg-blue-500 hover:bg-blue-600",
          )}
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          {loading ? "导入中..." : `确认导入 ${valid_count} 条数据`}
        </button>
      </div>
    </div>
  );
}
