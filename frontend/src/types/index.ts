export interface MetricCard {
  label: string;
  value: number;
  change: number;
  change_label: string;
  trend: "up" | "down" | "flat";
}

export interface TrendPoint {
  date: string;
  store_visits: number;
  test_drives: number;
  orders: number;
  deliveries: number;
}

export interface SalesRank {
  rank: number;
  user_id: number;
  name: string;
  orders: number;
  deliveries: number;
  test_drives: number;
  test_drive_cvr: number | null;
}

export interface OverdueFollowup {
  customer_id: number;
  name: string;
  level: string;
  overdue_days: number;
  next_followup_at: string | null;
}

export interface DashboardData {
  metrics: MetricCard[];
  trend: TrendPoint[];
  ranking: SalesRank[];
  overdue_followups: OverdueFollowup[];
  submission_status: {
    submitted: number;
    total: number;
    unsubmitted: number;
    unsubmitted_names: string[];
  };
}

export interface UserInfo {
  id: number;
  name: string;
  employee_id: string;
  phone: string | null;
  role: string;
  avatar_url: string | null;
  is_active: boolean;
}
