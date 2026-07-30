import apiClient from "./client";

export async function fetchDashboard(period = "today") {
  const res = await apiClient.get(`/dashboard/summary?period=${period}`);
  return res.data.data;
}

export async function loginApi(employeeId: string, password: string) {
  const res = await apiClient.post("/auth/login", { employee_id: employeeId, password });
  return res.data.data;
}
