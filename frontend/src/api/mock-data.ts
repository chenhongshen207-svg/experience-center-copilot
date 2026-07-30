import { MetricCard, TrendPoint, SalesRank, OverdueFollowup, DashboardData } from "@/types";

// Mock data fallback when API is unreachable
export const MOCK_DASHBOARD: DashboardData = {
  metrics: [
    { label: "进店量", value: 39, change: 11.4, change_label: "vs 上期", trend: "up" },
    { label: "试驾量", value: 28, change: 6.7, change_label: "vs 上期", trend: "down" },
    { label: "订单量", value: 9, change: 18.2, change_label: "vs 上期", trend: "down" },
    { label: "交付量", value: 6, change: 20.0, change_label: "vs 上期", trend: "up" },
  ],
  trend: [
    { date: "2026-07-23", store_visits: 36, test_drives: 28, orders: 10, deliveries: 6 },
    { date: "2026-07-24", store_visits: 47, test_drives: 34, orders: 14, deliveries: 9 },
    { date: "2026-07-25", store_visits: 43, test_drives: 32, orders: 11, deliveries: 7 },
    { date: "2026-07-26", store_visits: 39, test_drives: 28, orders: 9, deliveries: 6 },
    { date: "2026-07-27", store_visits: 35, test_drives: 25, orders: 8, deliveries: 5 },
    { date: "2026-07-28", store_visits: 41, test_drives: 30, orders: 11, deliveries: 7 },
    { date: "2026-07-29", store_visits: 39, test_drives: 28, orders: 9, deliveries: 6 },
  ],
  ranking: [
    { rank: 1, user_id: 3, name: "王销售", orders: 3, deliveries: 2, test_drives: 8, test_drive_cvr: 0.375 },
    { rank: 2, user_id: 5, name: "孙销售", orders: 2, deliveries: 2, test_drives: 7, test_drive_cvr: 0.2857 },
    { rank: 3, user_id: 4, name: "赵销售", orders: 2, deliveries: 1, test_drives: 7, test_drive_cvr: 0.2857 },
    { rank: 4, user_id: 6, name: "周销售", orders: 2, deliveries: 1, test_drives: 6, test_drive_cvr: 0.3333 },
  ],
  overdue_followups: [
    { customer_id: 3, name: "刘强", level: "B", overdue_days: 3, next_followup_at: "2026-07-26T10:00:00" },
    { customer_id: 8, name: "吴敏", level: "A", overdue_days: 1, next_followup_at: "2026-07-28T15:00:00" },
  ],
  submission_status: { submitted: 4, total: 6, unsubmitted: 2, unsubmitted_names: [] },
};
