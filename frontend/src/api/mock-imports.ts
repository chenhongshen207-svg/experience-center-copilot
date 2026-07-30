import type { ImportPreviewData, ImportResult } from "./imports";

const MOCK_PREVIEW_HEADERS: Record<string, string[]> = {
  daily_reports: ["日期", "销售员工号", "进店量", "试驾量", "订单量", "交付量", "备注"],
  customers: ["姓名", "电话", "性别", "来源", "等级", "状态", "销售顾问ID", "备注"],
  test_drives: ["客户姓名", "车型", "试驾日期", "销售顾问ID", "状态", "评分"],
};

const MOCK_PREVIEW_ROWS: Record<string, string[][]> = {
  daily_reports: [
    ["2026-07-28", "1", "42", "18", "5", "3", ""],
    ["2026-07-28", "2", "35", "14", "4", "2", "雨天客流少"],
  ],
  customers: [
    ["张三", "13800138001", "male", "walk_in", "A", "interested", "1", ""],
    ["李四", "13900139002", "female", "online_leads", "B", "new_lead", "2", "抖音线索"],
  ],
  test_drives: [
    ["王五", "蔚来 ET5", "2026-07-29", "1", "completed", "5"],
    ["赵六", "蔚来 ES6", "2026-07-30", "2", "scheduled", ""],
  ],
};

export function mockUploadExcel(dataType: string): ImportPreviewData {
  const headers = MOCK_PREVIEW_HEADERS[dataType] || ["列1", "列2"];
  const rows = MOCK_PREVIEW_ROWS[dataType] || [];

  return {
    session_key: "mock-session-" + Math.random().toString(36).slice(2, 10),
    type: dataType,
    headers,
    preview_rows: rows,
    total_count: rows.length,
    valid_count: rows.length,
    error_rows: [],
  };
}

export function mockConfirmImport(): ImportResult {
  return {
    message: "导入完成: 成功 2 条, 跳过 0 条",
    inserted: 2,
    skipped: 0,
    errors: [],
  };
}
