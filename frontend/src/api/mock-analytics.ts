export const MOCK_ANALYTICS = {
  funnel: {
    period: { start: "2026-07-01", end: "2026-07-29" },
    stages: [
      { stage: "store_visits", label: "进店", count: 856, rate: null },
      { stage: "test_drives", label: "试驾", count: 458, rate: 0.535 },
      { stage: "orders", label: "订单", count: 128, rate: 0.279 },
      { stage: "deliveries", label: "交付", count: 85, rate: 0.664 },
    ],
    overall_conversion: 0.099,
  },
  channel: {
    channels: [
      { source: "walk_in", label: "自然进店", total_customers: 58, percentage: 45.3, test_driven: 35, ordered: 18, test_drive_rate: 0.603, order_rate: 0.310 },
      { source: "online_leads", label: "线上线索", total_customers: 35, percentage: 27.3, test_driven: 18, ordered: 7, test_drive_rate: 0.514, order_rate: 0.200 },
      { source: "referral", label: "老客推荐", total_customers: 20, percentage: 15.6, test_driven: 14, ordered: 8, test_drive_rate: 0.700, order_rate: 0.400 },
      { source: "event", label: "活动引流", total_customers: 10, percentage: 7.8, test_driven: 6, ordered: 2, test_drive_rate: 0.600, order_rate: 0.200 },
      { source: "other", label: "其他", total_customers: 5, percentage: 3.9, test_driven: 2, ordered: 1, test_drive_rate: 0.400, order_rate: 0.200 },
    ],
  },
  comparison: {
    period: { start: "2026-07-01", end: "2026-07-29" },
    sales: [
      { user_id: 3, name: "王销售", store_visits: 185, test_drives: 98, orders: 28, deliveries: 18, test_drive_cvr: 0.286, visit_to_drive_cvr: 0.530 },
      { user_id: 4, name: "赵销售", store_visits: 160, test_drives: 82, orders: 22, deliveries: 15, test_drive_cvr: 0.268, visit_to_drive_cvr: 0.512 },
      { user_id: 5, name: "孙销售", store_visits: 172, test_drives: 90, orders: 25, deliveries: 16, test_drive_cvr: 0.278, visit_to_drive_cvr: 0.523 },
      { user_id: 6, name: "周销售", store_visits: 148, test_drives: 75, orders: 19, deliveries: 12, test_drive_cvr: 0.253, visit_to_drive_cvr: 0.507 },
    ],
    averages: { store_visits: 166.3, test_drives: 86.3, orders: 23.5, deliveries: 15.3, test_drive_cvr: 0.271, visit_to_drive_cvr: 0.518 },
  },
  weekly_trend: {
    weeks: [
      { week_start: "2026-06-01", week_end: "2026-06-07", store_visits: 198, test_drives: 102, orders: 28, deliveries: 18, test_drive_cvr: 0.275 },
      { week_start: "2026-06-08", week_end: "2026-06-14", store_visits: 210, test_drives: 110, orders: 32, deliveries: 20, test_drive_cvr: 0.291 },
      { week_start: "2026-06-15", week_end: "2026-06-21", store_visits: 205, test_drives: 108, orders: 30, deliveries: 19, test_drive_cvr: 0.278 },
      { week_start: "2026-06-22", week_end: "2026-06-28", store_visits: 215, test_drives: 112, orders: 33, deliveries: 21, test_drive_cvr: 0.295 },
      { week_start: "2026-06-29", week_end: "2026-07-05", store_visits: 220, test_drives: 115, orders: 34, deliveries: 22, test_drive_cvr: 0.296 },
      { week_start: "2026-07-06", week_end: "2026-07-12", store_visits: 212, test_drives: 108, orders: 31, deliveries: 20, test_drive_cvr: 0.287 },
      { week_start: "2026-07-13", week_end: "2026-07-19", store_visits: 225, test_drives: 118, orders: 35, deliveries: 23, test_drive_cvr: 0.297 },
      { week_start: "2026-07-20", week_end: "2026-07-26", store_visits: 230, test_drives: 120, orders: 36, deliveries: 24, test_drive_cvr: 0.300 },
    ],
  },
  kpi_progress: {
    period: "2026-07",
    days_elapsed: 29,
    days_total: 31,
    progress_pct: 0.935,
    targets: [
      { metric: "orders", label: "订单", target: 150, actual: 128, pct: 0.853, on_track: true },
      { metric: "deliveries", label: "交付", target: 100, actual: 85, pct: 0.850, on_track: true },
      { metric: "test_drive_cvr", label: "试驾转化率", target: 0.30, actual: 0.279, pct: 0.93, on_track: false },
    ],
  },
  cvr_trend: {
    series: [
      { week_start: "2026-05-01", test_drive_cvr: 0.310, test_drives: 85, orders: 26 },
      { week_start: "2026-05-08", test_drive_cvr: 0.295, test_drives: 90, orders: 27 },
      { week_start: "2026-05-15", test_drive_cvr: 0.305, test_drives: 88, orders: 27 },
      { week_start: "2026-05-22", test_drive_cvr: 0.285, test_drives: 92, orders: 26 },
      { week_start: "2026-05-29", test_drive_cvr: 0.292, test_drives: 87, orders: 25 },
      { week_start: "2026-06-05", test_drive_cvr: 0.280, test_drives: 95, orders: 27 },
      { week_start: "2026-06-12", test_drive_cvr: 0.275, test_drives: 102, orders: 28 },
      { week_start: "2026-06-19", test_drive_cvr: 0.268, test_drives: 98, orders: 26 },
      { week_start: "2026-06-26", test_drive_cvr: 0.282, test_drives: 100, orders: 28 },
      { week_start: "2026-07-03", test_drive_cvr: 0.290, test_drives: 105, orders: 30 },
      { week_start: "2026-07-10", test_drive_cvr: 0.278, test_drives: 108, orders: 30 },
      { week_start: "2026-07-17", test_drive_cvr: 0.285, test_drives: 112, orders: 32 },
    ],
    avg_cvr: 0.287,
    trend: "slightly_down",
  },
};
