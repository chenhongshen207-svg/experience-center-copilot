export interface ImportPreviewData {
  session_key: string;
  type: string;
  headers: string[];
  preview_rows: string[][];
  total_count: number;
  valid_count: number;
  error_rows: Array<{ row: number; errors: string[] }>;
}

export interface ImportResult {
  message: string;
  inserted: number;
  skipped: number;
  errors: Array<{ row: number; errors: string[] }>;
}

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function uploadExcel(file: File, dataType: string): Promise<ImportPreviewData> {
  const form = new FormData();
  form.append("file", file);
  form.append("data_type", dataType);

  const res = await fetch(`${BASE}/api/v1/imports/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  const json = await res.json();
  if (json.code !== 200) throw new Error(json.message || "Upload failed");
  return json.data;
}

export async function confirmImport(sessionKey: string, dataType: string): Promise<ImportResult> {
  const res = await fetch(`${BASE}/api/v1/imports/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_key: sessionKey, type: dataType }),
  });
  if (!res.ok) throw new Error(`Confirm failed: ${res.status}`);
  const json = await res.json();
  if (json.code !== 200) throw new Error(json.message || "Confirm failed");
  return json.data;
}

export function getTemplateUrl(dataType: string): string {
  return `${BASE}/api/v1/imports/template/${dataType}`;
}
