import { create } from "zustand";

export interface CustomerItem {
  id: number;
  name: string;
  phone: string;
  gender: string | null;
  vehicle_name: string | null;
  level: string;
  status: string;
  source: string;
  assigned_name: string | null;
  last_followup_at: string | null;
  next_followup_at: string | null;
  is_overdue: boolean;
  overdue_days: number;
  created_at: string | null;
}

export interface FollowupRecord {
  id: number;
  contact_type: string;
  direction: string;
  content: string;
  customer_response: string | null;
  next_followup_at: string | null;
  next_followup_note: string | null;
  created_at: string;
  user_name: string | null;
}

export interface CustomerDetail {
  id: number;
  name: string;
  phone: string;
  gender: string | null;
  vehicle_name: string | null;
  budget_min: number | null;
  budget_max: number | null;
  source: string;
  level: string;
  status: string;
  assigned_name: string | null;
  is_overdue: boolean;
  overdue_days: number;
  lost_reason: string | null;
  tags: string | null;
  notes: string | null;
  last_followup_at: string | null;
  next_followup_at: string | null;
  created_at: string | null;
  followups: FollowupRecord[];
  test_drive_count: number;
  order_count: number;
}

interface CustomerState {
  items: CustomerItem[];
  pagination: { page: number; page_size: number; total: number; total_pages: number };
  filters: { search: string; status: string; level: string; source: string; sort: string };
  loading: boolean;
  selectedId: number | null;
  detail: CustomerDetail | null;
  detailOpen: boolean;
  setItems: (items: CustomerItem[], pagination: CustomerState["pagination"]) => void;
  setFilters: (filters: Partial<CustomerState["filters"]>) => void;
  setLoading: (v: boolean) => void;
  selectCustomer: (id: number | null) => void;
  setDetail: (d: CustomerDetail | null) => void;
  setDetailOpen: (v: boolean) => void;
}

export const useCustomerStore = create<CustomerState>((set) => ({
  items: [],
  pagination: { page: 1, page_size: 10, total: 0, total_pages: 0 },
  filters: { search: "", status: "", level: "", source: "", sort: "created_at_desc" },
  loading: false,
  selectedId: null,
  detail: null,
  detailOpen: false,
  setItems: (items, pagination) => set({ items, pagination }),
  setFilters: (filters) => set((s) => ({ filters: { ...s.filters, ...filters } })),
  setLoading: (loading) => set({ loading }),
  selectCustomer: (id) => set({ selectedId: id }),
  setDetail: (detail) => set({ detail }),
  setDetailOpen: (detailOpen) => set({ detailOpen }),
}));
