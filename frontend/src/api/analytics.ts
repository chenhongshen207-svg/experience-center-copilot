import apiClient from "./client";

export async function fetchFunnel(startDate?: string, endDate?: string, userId?: number) {
  const params: Record<string, unknown> = {};
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;
  if (userId) params.user_id = userId;
  const res = await apiClient.get("/analytics/funnel", { params });
  return res.data.data;
}

export async function fetchChannel(startDate?: string, endDate?: string) {
  const params: Record<string, unknown> = {};
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;
  const res = await apiClient.get("/analytics/channel", { params });
  return res.data.data;
}

export async function fetchComparison(startDate?: string, endDate?: string) {
  const params: Record<string, unknown> = {};
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;
  const res = await apiClient.get("/analytics/comparison", { params });
  return res.data.data;
}

export async function fetchWeeklyTrend(weeks: number = 8) {
  const res = await apiClient.get("/analytics/trend-weekly", { params: { weeks } });
  return res.data.data;
}

export async function fetchKpiProgress(period: string = "this_month") {
  const res = await apiClient.get("/analytics/kpi-progress", { params: { period } });
  return res.data.data;
}

export async function fetchCvrTrend(weeks: number = 12, userId?: number) {
  const params: Record<string, unknown> = { weeks };
  if (userId) params.user_id = userId;
  const res = await apiClient.get("/analytics/test-drive-cvr-trend", { params });
  return res.data.data;
}
