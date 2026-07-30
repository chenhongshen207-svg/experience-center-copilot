import { create } from "zustand";
import type { DashboardData, UserInfo } from "@/types";

interface AuthState {
  user: UserInfo | null;
  token: string | null;
  setAuth: (user: UserInfo, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  setAuth: (user, token) => {
    localStorage.setItem("access_token", token);
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem("access_token");
    set({ user: null, token: null });
  },
}));

interface DashboardState {
  data: DashboardData | null;
  period: string;
  loading: boolean;
  setData: (data: DashboardData) => void;
  setPeriod: (period: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  data: null,
  period: "today",
  loading: false,
  setData: (data) => set({ data }),
  setPeriod: (period) => set({ period }),
  setLoading: (loading) => set({ loading }),
}));
