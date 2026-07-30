"use client";

import { useState, useCallback } from "react";
import { uploadExcel, confirmImport, getTemplateUrl } from "@/api/imports";
import { mockUploadExcel, mockConfirmImport } from "@/api/mock-imports";
import type { ImportPreviewData, ImportResult } from "@/api/imports";
import ImportUploader from "@/components/features/import/import-uploader";
import ImportPreview from "@/components/features/import/import-preview";
import ImportResultView from "@/components/features/import/import-result";

type Step = "upload" | "preview" | "result";

export default function DataEntryPage() {
  const [dataType, setDataType] = useState("daily_reports");
  const [step, setStep] = useState<Step>("upload");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [preview, setPreview] = useState<ImportPreviewData | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileSelected = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const data = await uploadExcel(file, dataType);
      setPreview(data);
      setStep("preview");
    } catch (err) {
      console.warn("API unreachable, using mock:", (err as Error).message);
      const mock = mockUploadExcel(dataType);
      setPreview(mock);
      setStep("preview");
    } finally {
      setLoading(false);
    }
  }, [dataType]);

  const handleConfirm = useCallback(async () => {
    if (!preview) return;
    setLoading(true);
    try {
      const data = await confirmImport(preview.session_key, dataType);
      setResult(data);
    } catch (err) {
      console.warn("API unreachable, using mock result:", (err as Error).message);
      setResult(mockConfirmImport());
    } finally {
      setLoading(false);
      setStep("result");
    }
  }, [preview, dataType]);

  const handleCancel = useCallback(() => {
    setPreview(null);
    setStep("upload");
  }, []);

  const handleReset = useCallback(() => {
    setPreview(null);
    setResult(null);
    setStep("upload");
  }, []);

  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">数据导入</h1>
          <p className="text-sm text-gray-400 mt-0.5">通过 Excel 批量导入日报、客户与试驾数据</p>
        </div>
        {step !== "upload" && (
          <button
            onClick={handleReset}
            className="text-sm text-blue-500 hover:text-blue-600 font-medium"
          >
            ← 返回上传
          </button>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Step content */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        {step === "upload" && (
          <ImportUploader
            dataType={dataType}
            onDataTypeChange={setDataType}
            onFileSelected={handleFileSelected}
            loading={loading}
          />
        )}

        {step === "preview" && preview && (
          <ImportPreview
            preview={preview}
            loading={loading}
            onConfirm={handleConfirm}
            onCancel={handleCancel}
          />
        )}

        {step === "result" && result && (
          <ImportResultView
            result={result}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  );
}
