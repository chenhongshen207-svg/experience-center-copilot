import apiClient from "./client";

export interface DailyReportItem {
  id: number;
  user_id: number;
  user_name: string;
  report_date: string;
  store_visits: number;
  test_drives: number;
  orders_count: number;
  deliveries: number;
  test_drive_cvr: number | null;
  visit_to_drive_cvr: number | null;
  notes: string | null;
  status: "submitted" | "reviewed" | "rejected" | "locked";
  is_anomaly: boolean;
  anomaly_reason: string | null;
  reviewed_by: number | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
}

export interface DailyReportDetail extends DailyReportItem {
  updated_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: { page: number; page_size: number; total: number; total_pages: number };
}

export interface MonthlyStats {
  year: number;
  month: number;
  total_days: number;
  reported_days: number;
  approved_days: number;
  total_visits: number;
  total_drives: number;
  total_orders: number;
  total_deliveries: number;
  avg_cvr: number;
  submission_rate: number;
}

export async function fetchMyReports(
  startDate?: string,
  endDate?: string,
  status?: string,
  page = 1,
  pageSize = 31,
): Promise<PaginatedResponse<DailyReportItem>> {
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);
  if (status) params.set("status", status);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  const { data } = await apiClient.get(`/daily-reports?${params}`);
  return data.data;
}

export async function checkToday(): Promise<DailyReportItem | null> {
  const { data } = await apiClient.get("/daily-reports/today");
  return data.data;
}

export async function fetchReportDetail(reportId: number): Promise<DailyReportDetail> {
  const { data } = await apiClient.get(`/daily-reports/${reportId}`);
  return data.data;
}

export async function submitDailyReport(body: {
  report_date: string;
  store_visits: number;
  test_drives: number;
  orders_count: number;
  deliveries: number;
  notes?: string;
}): Promise<DailyReportItem> {
  const { data } = await apiClient.post("/daily-reports", body);
  return data.data;
}

export async function updateDailyReport(
  reportId: number,
  body: Partial<{
    store_visits: number;
    test_drives: number;
    orders_count: number;
    deliveries: number;
    notes: string;
  }>,
): Promise<DailyReportItem> {
  const { data } = await apiClient.put(`/daily-reports/${reportId}`, body);
  return data.data;
}

export async function fetchPendingReviews(
  page = 1,
  pageSize = 20,
): Promise<PaginatedResponse<DailyReportItem>> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  const { data } = await apiClient.get(`/daily-reports/reviews/pending?${params}`);
  return data.data;
}

export async function reviewReport(
  reportId: number,
  action: "approved" | "rejected",
  reviewNote?: string,
): Promise<DailyReportItem> {
  const { data } = await apiClient.post(`/daily-reports/${reportId}/review`, {
    action,
    review_note: reviewNote || "",
  });
  return data.data;
}

export async function fetchMonthlyStats(
  year?: number,
  month?: number,
): Promise<MonthlyStats> {
  const params = new URLSearchParams();
  if (year) params.set("year", String(year));
  if (month) params.set("month", String(month));
  const { data } = await apiClient.get(`/daily-reports/stats/monthly?${params}`);
  return data.data;
}
