import type { CustomerItem, CustomerDetail, FollowupRecord } from "@/stores/customer-store";

export const MOCK_CUSTOMERS: CustomerItem[] = [
  { id: 1, name: "张伟", phone: "139****1234", gender: "male", vehicle_name: "ES6 行政版", level: "A", status: "test_driven", source: "walk_in", assigned_name: "王销售", last_followup_at: "2026-07-29 14:32", next_followup_at: "2026-07-31 10:00", is_overdue: false, overdue_days: 0, created_at: "2026-07-15" },
  { id: 2, name: "王芳", phone: "139****5678", gender: "female", vehicle_name: "ET5 标准版", level: "B", status: "contacted", source: "online_leads", assigned_name: "赵销售", last_followup_at: "2026-07-27 10:15", next_followup_at: "2026-07-29 09:00", is_overdue: true, overdue_days: 2, created_at: "2026-07-18" },
  { id: 3, name: "刘强", phone: "139****9012", gender: "male", vehicle_name: "ET7 旗舰版", level: "C", status: "test_driven", source: "referral", assigned_name: "李四", last_followup_at: "2026-07-29 16:00", next_followup_at: null, is_overdue: false, overdue_days: 0, created_at: "2026-07-20" },
  { id: 4, name: "陈静", phone: "139****3456", gender: "female", vehicle_name: "ES8 旗舰版", level: "A", status: "ordered", source: "walk_in", assigned_name: "李四", last_followup_at: "2026-07-29 11:20", next_followup_at: "2026-08-01 15:00", is_overdue: false, overdue_days: 0, created_at: "2026-07-22" },
  { id: 5, name: "杨帆", phone: "139****7890", gender: "male", vehicle_name: "EC7 轿跑版", level: "B", status: "interested", source: "event", assigned_name: "孙销售", last_followup_at: "2026-07-25 09:00", next_followup_at: "2026-07-28 14:00", is_overdue: true, overdue_days: 3, created_at: "2026-07-10" },
  { id: 6, name: "黄婷", phone: "159****2345", gender: "female", vehicle_name: "ET5 Touring", level: "A", status: "delivered", source: "referral", assigned_name: "周销售", last_followup_at: "2026-07-28 16:00", next_followup_at: null, is_overdue: false, overdue_days: 0, created_at: "2026-07-05" },
  { id: 7, name: "周磊", phone: "159****6789", gender: "male", vehicle_name: null, level: "D", status: "lost", source: "online_leads", assigned_name: "王销售", last_followup_at: "2026-07-20 11:00", next_followup_at: null, is_overdue: false, overdue_days: 0, created_at: "2026-06-28" },
  { id: 8, name: "吴敏", phone: "159****0123", gender: "female", vehicle_name: "ES6 性能版", level: "A", status: "test_drive_booked", source: "walk_in", assigned_name: "赵销售", last_followup_at: "2026-07-28 15:00", next_followup_at: "2026-07-29 10:00", is_overdue: true, overdue_days: 1, created_at: "2026-07-25" },
  { id: 9, name: "徐涛", phone: "177****4567", gender: "male", vehicle_name: "ET9 旗舰版", level: "B", status: "new_lead", source: "event", assigned_name: "孙销售", last_followup_at: null, next_followup_at: null, is_overdue: false, overdue_days: 0, created_at: "2026-07-29" },
  { id: 10, name: "孙丽", phone: "177****8901", gender: "female", vehicle_name: "ES8 旗舰版", level: "C", status: "contacted", source: "walk_in", assigned_name: "周销售", last_followup_at: "2026-07-29 09:30", next_followup_at: "2026-08-02 11:00", is_overdue: false, overdue_days: 0, created_at: "2026-07-27" },
  { id: 11, name: "胡军", phone: "186****3456", gender: "male", vehicle_name: "ET7 旗舰版", level: "A", status: "ordered", source: "walk_in", assigned_name: "王销售", last_followup_at: "2026-07-29 09:00", next_followup_at: "2026-08-05 10:00", is_overdue: false, overdue_days: 0, created_at: "2026-07-19" },
  { id: 12, name: "林雪", phone: "186****7890", gender: "female", vehicle_name: "ES6 行政版", level: "B", status: "interested", source: "online_leads", assigned_name: "赵销售", last_followup_at: "2026-07-24 14:00", next_followup_at: "2026-07-28 16:00", is_overdue: true, overdue_days: 3, created_at: "2026-07-16" },
];

export const MOCK_DETAIL: Record<number, CustomerDetail> = {
  1: {
    id: 1, name: "张伟", phone: "139****1234", gender: "male", vehicle_name: "ES6 行政版",
    budget_min: 30, budget_max: 40, source: "walk_in", level: "A", status: "test_driven",
    assigned_name: "王销售", is_overdue: false, overdue_days: 0,
    lost_reason: null, tags: "家庭用户,关注续航", notes: "对ES6行政版很满意，老婆也同意买",
    last_followup_at: "2026-07-29 14:32", next_followup_at: "2026-07-31 10:00",
    created_at: "2026-07-15", followups: [
      { id: 3, contact_type: "phone", direction: "outbound", content: "电话沟通约15分钟，客户对ES6感兴趣，预算30-40万，主要用家庭出行。约了下周二试驾ES6行政版。", customer_response: "positive", next_followup_at: "2026-07-31 10:00", next_followup_note: "客户说下周二再联系，提前准备好ES6试驾车", created_at: "2026-07-29 14:32", user_name: "王销售" },
      { id: 2, contact_type: "wechat", direction: "outbound", content: "发送ES6配置对比表和金融方案，客户表示会仔细看看", customer_response: "neutral", next_followup_at: null, next_followup_note: null, created_at: "2026-07-26 09:15", user_name: "王销售" },
      { id: 1, contact_type: "in_store", direction: "inbound", content: "首次接触，客户进店看ES6和ET5。主要需求：家庭出行，预算30-40万，看重空间和续航。", customer_response: "positive", next_followup_at: null, next_followup_note: null, created_at: "2026-07-20 15:00", user_name: "王销售" },
    ],
    test_drive_count: 1, order_count: 0,
  },
  2: {
    id: 2, name: "王芳", phone: "139****5678", gender: "female", vehicle_name: "ET5 标准版",
    budget_min: 25, budget_max: 35, source: "online_leads", level: "B", status: "contacted",
    assigned_name: "赵销售", is_overdue: true, overdue_days: 2,
    lost_reason: null, tags: "线上线索,关注智能化", notes: null,
    last_followup_at: "2026-07-27 10:15", next_followup_at: "2026-07-29 09:00",
    created_at: "2026-07-18", followups: [
      { id: 1, contact_type: "phone", direction: "outbound", content: "首次致电，客户通过官网留资，对ET5标准和智能化配置感兴趣。约了到店试驾。", customer_response: "positive", next_followup_at: "2026-07-29 09:00", next_followup_note: "提醒客户到店试驾ET5", created_at: "2026-07-27 10:15", user_name: "赵销售" },
    ],
    test_drive_count: 0, order_count: 0,
  },
};
