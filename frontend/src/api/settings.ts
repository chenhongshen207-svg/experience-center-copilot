import apiClient from "./client";

export interface UserProfile {
  id: number;
  name: string;
  employee_id: string;
  phone: string | null;
  role: string;
  avatar_url: string | null;
  is_active: boolean;
  last_login_at: string | null;
}

export async function fetchProfile(): Promise<UserProfile> {
  const { data } = await apiClient.get("/settings/profile");
  return data.data;
}

export async function updateProfile(body: {
  name: string;
  phone?: string | null;
  avatar_url?: string | null;
}): Promise<UserProfile> {
  const { data } = await apiClient.put("/settings/profile", body);
  return data.data;
}

export async function changePassword(body: {
  old_password: string;
  new_password: string;
}): Promise<void> {
  await apiClient.put("/settings/password", body);
}
