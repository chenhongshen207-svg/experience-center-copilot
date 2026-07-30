import type { DailyReportItem, PaginatedResponse, MonthlyStats } from "./daily-reports";

const MOCK_USER_ID = 3;

const MOCK_ITEMS: DailyReportItem[] = [
  { id: 1, user_id: 3, user_name: "王销售", report_date: "2026-07-29", store_visits: 18, test_drives: 10, orders_count: 3, deliveries: 2, test_drive_cvr: 0.300, visit_to_drive_cvr: 0.556, notes: "今日客户质量较好，A级客户较多", status: "reviewed", is_anomaly: false, anomaly_reason: null, reviewed_by: 1, reviewer_name: "张经理", reviewed_at: "2026-07-29 20:15", review_note: "数据正常", created_at: "2026-07-29 18:30" },
  { id: 2, user_id: 3, user_name: "王销售", report_date: "2026-07-28", store_visits: 15, test_drives: 8, orders_count: 2, deliveries: 1, test_drive_cvr: 0.250, visit_to_drive_cvr: 0.533, notes: null, status: "reviewed", is_anomaly: false, anomaly_reason: null, reviewed_by: 1, reviewer_name: "张经理", reviewed_at: "2026-07-28 19:40", review_note: "良好", created_at: "2026-07-28 17:45" },
  { id: 3, user_id: 3, user_name: "王销售", report_date: "2026-07-27", store_visits: 22, test_drives: 12, orders_count: 4, deliveries: 3, test_drive_cvr: 0.333, visit_to_drive_cvr: 0.545, notes: "周末客流大", status: "reviewed", is_anomaly: false, anomaly_reason: null, reviewed_by: 1, reviewer_name: "张经理", reviewed_at: "2026-07-27 20:10", review_note: "周末表现好", created_at: "2026-07-27 18:20" },
  { id: 4, user_id: 3, user_name: "王销售", report_date: "2026-07-26", store_visits: 16, test_drives: 9, orders_count: 2, deliveries: 2, test_drive_cvr: 0.222, visit_to_drive_cvr: 0.563, notes: null, status: "reviewed", is_anomaly: false, anomaly_reason: null, reviewed_by: 1, reviewer_name: "张经理", reviewed_at: "2026-07-26 19:30", review_note: "可以", created_at: "2026-07-26 17:55" },
  { id: 5, user_id: 3, user_name: "王销售", report_date: "2026-07-25", store_visits: 14, test_drives: 7, orders_count: 1, deliveries: 1, test_drive_cvr: 0.143, visit_to_drive_cvr: 0.500, notes: "周一通常偏淡", status: "reviewed", is_anomaly: false, anomaly_reason: null, reviewed_by: 1, reviewer_name: "张经理", reviewed_at: "2026-07-25 19:45", review_note: "周一正常", created_at: "2026-07-25 18:10" },
  { id: 6, user_id: 3, user_name: "王销售", report_date: "2026-07-24", store_visits: 210, test_drives: 45, orders_count: 8, deliveries: 5, test_drive_cvr: 0.178, visit_to_drive_cvr: 0.214, notes: "今天有团购活动", status: "submitted", is_anomaly: true, anomaly_reason: null, reviewed_by: null, reviewer_name: null, reviewed_at: null, review_note: null, created_at: "2026-07-24 18:00" },
  { id: 7, user_id: 3, user_name: "王销售", report_date: "2026-07-23", store_visits: 17, test_drives: 9, orders_count: 3, deliveries: 1, test_drive_cvr: 0.333, visit_to_drive_cvr: 0.529, notes: null, status: "rejected", is_anomaly: false, anomaly_reason: null, reviewed_by: 1, reviewer_name: "张经理", reviewed_at: "2026-07-23 20:00", review_note: "交付数据与系统不一致，请核实", created_at: "2026-07-23 17:30" },
  { id: 8, user_id: 4, user_name: "赵销售", report_date: "2026-07-29", store_visits: 12, test_drives: 6, orders_count: 2, deliveries: 1, test_drive_cvr: 0.333, visit_to_drive_cvr: 0.500, notes: null, status: "submitted", is_anomaly: false, anomaly_reason: null, reviewed_by: null, reviewer_name: null, reviewed_at: null, review_note: null, created_at: "2026-07-29 17:50" },
  { id: 9, user_id: 5, user_name: "孙销售", report_date: "2026-07-29", store_visits: 20, test_drives: 11, orders_count: 4, deliveries: 2, test_drive_cvr: 0.364, visit_to_drive_cvr: 0.550, notes: "老客户转介绍2组", status: "submitted", is_anomaly: false, anomaly_reason: null, reviewed_by: null, reviewer_name: null, reviewed_at: null, review_note: null, created_at: "2026-07-29 18:15" },
  { id: 10, user_id: 6, user_name: "周销售", report_date: "2026-07-29", store_visits: 10, test_drives: 5, orders_count: 1, deliveries: 0, test_drive_cvr: 0.200, visit_to_drive_cvr: 0.500, notes: null, status: "submitted", is_anomaly: false, anomaly_reason: null, reviewed_by: null, reviewer_name: null, reviewed_at: null, review_note: null, created_at: "2026-07-29 16:40" },
];

const MOCK_PENDING: DailyReportItem[] = MOCK_ITEMS.filter((i) => i.status === "submitted");

const MOCK_MONTHLY: MonthlyStats = {
  year: 2026, month: 7,
  total_days: 31, reported_days: 25, approved_days: 22,
  total_visits: 536, total_drives: 406, total_orders: 167, total_deliveries: 92,
  avg_cvr: 0.411, submission_rate: 0.86,
};

export {
  MOCK_ITEMS,
  MOCK_PENDING,
  MOCK_MONTHLY,
  MOCK_USER_ID,
};
