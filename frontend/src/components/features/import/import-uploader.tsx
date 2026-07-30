"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, Download, FileSpreadsheet, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getTemplateUrl } from "@/api/imports";

interface Props {
  dataType: string;
  onDataTypeChange: (t: string) => void;
  onFileSelected: (file: File) => void;
  loading: boolean;
}

const DATA_TYPES = [
  { key: "daily_reports", label: "日报数据", desc: "每日进店、试驾、订单、交付" },
  { key: "customers", label: "客户数据", desc: "客户基本信息与跟进状态" },
  { key: "test_drives", label: "试驾记录", desc: "试驾预约、完成与评分" },
];

export default function ImportUploader({ dataType, onDataTypeChange, onFileSelected, loading }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      setFileName(file.name);
      onFileSelected(file);
    },
    [onFileSelected],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f && (f.name.endsWith(".xlsx") || f.name.endsWith(".xls"))) {
        handleFile(f);
      }
    },
    [handleFile],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  return (
    <div className="space-y-5">
      {/* Type selector */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">选择数据类型</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {DATA_TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => { onDataTypeChange(t.key); setFileName(null); }}
              disabled={loading}
              className={cn(
                "text-left px-4 py-3 rounded-xl border-2 transition-colors",
                dataType === t.key
                  ? "border-blue-400 bg-blue-50/50"
                  : "border-gray-200 bg-white hover:border-gray-300",
              )}
            >
              <p className="text-sm font-semibold text-gray-900">{t.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{t.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Template download */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400">没有模板？</span>
        <a
          href={getTemplateUrl(dataType)}
          download
          className="inline-flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600 font-medium"
        >
          <Download size={14} />
          下载{dataType === "daily_reports" ? "日报" : dataType === "customers" ? "客户" : "试驾"}模板
        </a>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors",
          dragOver ? "border-blue-400 bg-blue-50/30" : "border-gray-300 hover:border-gray-400 bg-gray-50/50",
          loading && "pointer-events-none opacity-50",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleChange}
          className="hidden"
        />

        {fileName ? (
          <div className="flex items-center justify-center gap-3">
            <FileSpreadsheet size={32} className="text-emerald-500" />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-900">{fileName}</p>
              <p className="text-xs text-gray-400">点击重新选择</p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setFileName(null); }}
              className="p-1 rounded-full hover:bg-gray-200"
            >
              <X size={16} className="text-gray-400" />
            </button>
          </div>
        ) : (
          <>
            <Upload size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500 mb-1">
              拖拽 Excel 文件到此处，或<span className="text-blue-500">点击选择</span>
            </p>
            <p className="text-xs text-gray-400">支持 .xlsx / .xls 格式</p>
          </>
        )}
      </div>
    </div>
  );
}
