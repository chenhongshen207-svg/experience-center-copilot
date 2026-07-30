# 客户中心页面 — 完成报告

## 概述

客户中心（Customer Center）是 Experience Center Sales Ops Copilot 的第二页面，提供客户全生命周期管理：线索列表浏览、多维度筛选排序、客户详情查看、跟进记录时间线。

## 前端

### 页面路由
- `/customers` — 客户列表页（服务端静态渲染 + 客户端数据加载）

### 组件
| 组件 | 路径 | 功能 |
|---|---|---|
| `CustomersPage` | `src/app/(app)/customers/page.tsx` | 主页面，组合筛选栏 + 表格 + 详情面板 |
| `CustomerFilterBar` | `src/components/features/customers/customer-filter-bar.tsx` | 搜索框 + 状态下拉 + 等级下拉 + 来源下拉 + 清除筛选 + 新建按钮 |
| `CustomerTable` | `src/components/features/customers/customer-table.tsx` | 数据表格：排序、状态标签、等级标记、逾期标识、骨架加载态 |
| `CustomerDetailPanel` | `src/components/features/customers/customer-detail-panel.tsx` | 480px 右侧滑出面板：客户信息卡 + 统计 + 跟进时间线 + 添加跟进表单 |

### 状态管理
- `src/stores/customer-store.ts` — Zustand store：items、pagination、filters、loading、selectedId、detail、detailOpen

### API 层
- `src/api/customers.ts` — fetchCustomers、fetchCustomerDetail、createCustomer、updateCustomer、addFollowup

### Mock 数据
- `src/api/mock-customers.ts` — 12 条客户列表数据 + 2 条客户详情数据（含跟进记录），前端离线可用

## 后端

### API 端点
| Method | Endpoint | 说明 |
|---|---|---|
| GET | `/api/v1/customers` | 分页列表，支持 search/status/level/source/assigned_to/sort |
| GET | `/api/v1/customers/{id}` | 客户详情，含跟进记录 |
| POST | `/api/v1/customers` | 创建客户 |
| PUT | `/api/v1/customers/{id}` | 更新客户 |
| POST | `/api/v1/customers/{id}/followups` | 添加跟进记录 |

### Schema
- `backend/app/schemas/customer.py` — CustomerListItem、CustomerDetail、CustomerCreate、CustomerUpdate、FollowupRecord、FollowupCreate
- `backend/app/models/customer.py` — SQLAlchemy Customer 模型（含 CHECK 约束）

### 路由
- `backend/app/routers/customers.py` — 5 个端点完整实现

## 数据模型

**客户状态流转：** `new_lead → contacted → interested → test_drive_booked → test_driven → ordered → delivered (or lost)`

**客户等级：** A（高意向）、B（中意向）、C（低意向）、D（无效）

**线索来源：** walk_in / online_leads / referral / event / phone

## 运行方式

```bash
# 后端
cd backend && uvicorn app.main:app --reload --port 8000

# 前端
cd frontend && npx next dev --port 3000
```

前端即使后端离线也可通过 Mock 数据完整演示客户列表和详情功能。

## 文件清单

```
frontend/
  src/
    app/(app)/customers/page.tsx
    components/features/customers/
      customer-filter-bar.tsx
      customer-table.tsx
      customer-detail-panel.tsx
    stores/customer-store.ts
    api/customers.ts
    api/mock-customers.ts
  mock/customers.json

backend/
  app/
    routers/customers.py
    schemas/customer.py
    models/customer.py
```
