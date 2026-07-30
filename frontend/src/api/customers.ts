import apiClient from "./client";

export interface CustomerListParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  level?: string;
  source?: string;
  assigned_to?: number;
  sort?: string;
}

export async function fetchCustomers(params: CustomerListParams = {}) {
  const res = await apiClient.get("/customers", { params });
  return res.data.data;
}

export async function fetchCustomerDetail(id: number) {
  const res = await apiClient.get(`/customers/${id}`);
  return res.data.data;
}

export async function createCustomer(data: Record<string, unknown>) {
  const res = await apiClient.post("/customers", data);
  return res.data.data;
}

export async function updateCustomer(id: number, data: Record<string, unknown>) {
  const res = await apiClient.put(`/customers/${id}`, data);
  return res.data.data;
}

export async function addFollowup(id: number, data: Record<string, unknown>) {
  const res = await apiClient.post(`/customers/${id}/followups`, data);
  return res.data.data;
}
