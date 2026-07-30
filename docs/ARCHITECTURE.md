# Experience Center Sales Ops Copilot

## 新能源汽车体验中心销售运营AI助手 · 系统架构设计文档

---

**版本**：v1.0
**作者**：陈洪燊
**日期**：2026-07-29
**状态**：初稿 · 待评审
**前置**：PRD v1.0

---

# 目录

1. [架构总览](#1-架构总览)
2. [前端架构](#2-前端架构)
3. [后端架构](#3-后端架构)
4. [数据库设计](#4-数据库设计)
5. [AI模块架构](#5-ai模块架构)
6. [安全架构](#6-安全架构)
7. [部署架构](#7-部署架构)
8. [项目目录结构](#8-项目目录结构)
9. [技术选型说明](#9-技术选型说明)
10. [关键技术决策记录](#10-关键技术决策记录)

---

# 1. 架构总览

## 1.1 系统定位

Experience Center Sales Ops Copilot 是一个**前后端分离的单体应用**，面向单店或小规模门店网络（1-3家门店、5-20个用户）的销售运营场景。

架构设计原则：
- **简单优先**——MVP阶段单体部署，避免过早微服务化
- **模块化内部**——虽然部署是单体的，但代码按模块严格分层
- **前后端分离**——Next.js前端 + FastAPI后端，通过RESTful API通信
- **Provider模式**——AI层使用Provider模式，方便切换大模型
- **SOLID原则**——每个模块职责单一，文件≤300行

## 1.2 系统分层架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        用户接口层 (User Interface)               │
│                                                                 │
│  ┌──────────────────────────┐  ┌──────────────────────────┐     │
│  │   Next.js 15 (React 19)  │  │   Responsive Web         │     │
│  │   TypeScript + Tailwind  │  │   (Desktop + Mobile)     │     │
│  │   shadcn/ui Components   │  │                          │     │
│  └────────────┬─────────────┘  └──────────────────────────┘     │
│               │                                                  │
│               │  HTTP/HTTPS (RESTful JSON)                      │
│               │  Authentication: JWT Bearer Token               │
│               │                                                  │
├───────────────┼──────────────────────────────────────────────────┤
│               ↓          应用服务层 (Application Layer)           │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   FastAPI (Python 3.11+)                  │    │
│  │                                                          │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │    │
│  │  │ Auth     │ │ Dashboard│ │ Customer │ │ Analytics│   │    │
│  │  │ Module   │ │ Module   │ │ Module   │ │ Module   │   │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │    │
│  │  │ Data     │ │ AI       │ │ Report   │ │ Settings │   │    │
│  │  │ Entry    │ │ Module   │ │ Module   │ │ Module   │   │    │
│  │  │ Module   │ │          │ │          │ │          │   │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │    │
│  │                                                          │    │
│  │  ┌──────────────────────────────────────────────────┐    │    │
│  │  │           Middleware Stack                        │    │    │
│  │  │  JWT Auth │ RBAC │ CORS │ Rate Limit │ Logging  │    │    │
│  │  └──────────────────────────────────────────────────┘    │    │
│  └────────────┬───────────────┬────────────────────────────┘    │
│               │               │                                  │
│               │               │                                  │
├───────────────┼───────────────┼──────────────────────────────────┤
│               ↓               ↓         数据与AI层               │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────────────────┐        │
│  │     SQLite 3      │  │       AI Service Layer       │        │
│  │                   │  │                              │        │
│  │  - daily_data     │  │  ┌──────────────────────┐    │        │
│  │  - customers      │  │  │   AIProvider         │    │        │
│  │  - customer_logs  │  │  │   (Abstract Base)    │    │        │
│  │  - users          │  │  └──────────┬───────────┘    │        │
│  │  - stores         │  │             │                │        │
│  │  - vehicle_models │  │  ┌──────────┼───────────┐    │        │
│  │  - settings       │  │  │          │           │    │        │
│  │  - ai_logs        │  │  ↓          ↓           ↓    │        │
│  │                   │  │ OpenAI   Claude    (Future)  │        │
│  └──────────────────┘  │ Provider  Provider  Provider  │        │
│                        └──────────────────────────────┘        │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────────────────┐        │
│  │   Pandas Layer   │  │     File System / Uploads    │        │
│  │  - 数据聚合计算    │  │  - Excel导入导出             │        │
│  │  - 趋势分析       │  │  - PDF日报生成               │        │
│  │  - 异常检测       │  │  - 数据备份                  │        │
│  └──────────────────┘  └──────────────────────────────┘        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 1.3 请求生命周期

```
                         ┌──────────┐
                         │  Browser │
                         └────┬─────┘
                              │
                    ① HTTP Request
                     (JWT in Header)
                              │
                              ↓
                    ┌─────────────────┐
                    │  Next.js Server │  ← SSR/SSG 页面渲染
                    │  (Port 3000)    │  ← API Route 代理
                    └────────┬────────┘
                             │
                    ② Proxy to Backend
                     (/api/* → FastAPI)
                             │
                             ↓
                    ┌─────────────────┐
                    │  FastAPI Server │
                    │  (Port 8000)    │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ③ JWT验证         ④ RBAC检查      ⑤ 参数校验
     (Middleware)      (Dependency)    (Pydantic)
              │              │              │
              └──────────────┼──────────────┘
                             │
                    ⑥ 业务逻辑处理
                    (Service Layer)
                             │
              ┌──────────────┼──────────────┐
              │              │              │
              ↓              ↓              ↓
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │  SQLite  │  │  Pandas  │  │  OpenAI  │
        │  Query   │  │  计算     │  │  API     │
        └──────────┘  └──────────┘  └──────────┘
              │              │              │
              └──────────────┼──────────────┘
                             │
                    ⑦ 组装Response
                    (JSON / File)
                             │
                             ↓
                    ⑧ 返回浏览器
                    (JSON Response)
```

## 1.4 技术栈总览

| 层级 | 技术 | 版本 | 用途 |
|------|------|------|------|
| **前端框架** | Next.js | 15.x | React全栈框架，App Router |
| **UI语言** | TypeScript | 5.x | 类型安全 |
| **CSS** | TailwindCSS | 4.x | 原子化样式 |
| **组件库** | shadcn/ui | latest | 无依赖UI组件 |
| **状态管理** | Zustand | 5.x | 轻量全局状态 |
| **表单** | React Hook Form | 7.x | 表单校验 |
| **表格** | TanStack Table | 8.x | 可排序/筛选表格 |
| **图表** | ECharts (echarts-for-react) | 5.x | 数据可视化 |
| **HTTP客户端** | Axios | 1.x | API请求 + 拦截器 |
| **后端框架** | FastAPI | 0.115+ | Python异步Web框架 |
| **ORM** | SQLAlchemy | 2.x | 数据库ORM |
| **数据校验** | Pydantic | 2.x | 请求/响应模型 |
| **数据分析** | Pandas | 2.x | 数据聚合与统计 |
| **认证** | PyJWT + passlib | latest | JWT签发/验证 + 密码哈希 |
| **AI SDK** | openai (Python) | 1.x | OpenAI API调用 |
| **文件处理** | openpyxl + reportlab | latest | Excel读写 + PDF生成 |
| **数据库** | SQLite | 3 (内置) | 轻量文件数据库 |
| **容器化** | Docker + Docker Compose | latest | 一键部署 |
| **前端部署** | Vercel | - | 免费前端托管 |
| **后端部署** | Render | - | 免费Python托管 |

---

# 2. 前端架构

## 2.1 技术架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js 15 (App Router)                   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    Layout Layer                       │  │
│  │  RootLayout (providers: Auth, Theme, Toast)          │  │
│  │  └─ AuthLayout (/login)                              │  │
│  │  └─ AppLayout  (/dashboard, /data-entry, ...)        │  │
│  │     ├─ Sidebar (导航栏)                               │  │
│  │     ├─ Header  (用户信息 + 面包屑)                     │  │
│  │     └─ Main Content Area                             │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    Page Layer                         │  │
│  │  /login        → LoginPage                           │  │
│  │  /dashboard    → DashboardPage                       │  │
│  │  /data-entry   → DataEntryPage                       │  │
│  │  /customers    → CustomersPage                       │  │
│  │  /analytics    → AnalyticsPage                       │  │
│  │  /ai-assistant → AIAssistantPage                     │  │
│  │  /settings     → SettingsPage (admin only)           │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                  Component Layer                      │  │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌──────────────┐  │  │
│  │  │ ui/    │ │charts/ │ │tables/ │ │features/     │  │  │
│  │  │ Button │ │Line    │ │DataTbl │ │MetricCard    │  │  │
│  │  │ Input  │ │Funnel  │ │CustTbl │ │SalesRanking  │  │  │
│  │  │ Dialog │ │Pie     │ │Paginat │ │FollowupList  │  │  │
│  │  │ Form   │ │Bar     │ │Filter  │ │AIChatPanel   │  │  │
│  │  │ ...    │ │ ...    │ │ ...    │ │ ...          │  │  │
│  │  └────────┘ └────────┘ └────────┘ └──────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   State Layer                         │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │  │
│  │  │ authStore│  │dataStore │  │  customerStore   │   │  │
│  │  │ (Zustand)│  │ (Zustand)│  │  (Zustand)       │   │  │
│  │  └──────────┘  └──────────┘  └──────────────────┘   │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │  │
│  │  │ uiStore  │  │ aiStore  │  │  analyticsStore  │   │  │
│  │  │ (Zustand)│  │ (Zustand)│  │  (Zustand)       │   │  │
│  │  └──────────┘  └──────────┘  └──────────────────┘   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   Service Layer                       │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │  api/ (Axios instances + interceptors)          │  │  │
│  │  │  - authApi.ts    (login, logout, refresh)      │  │  │
│  │  │  - dashboardApi.ts (getDashboard, getRanking)  │  │  │
│  │  │  - dataEntryApi.ts (submitDaily, getStatus)    │  │  │
│  │  │  - customerApi.ts (CRUD + followup)            │  │  │
│  │  │  - analyticsApi.ts (funnel, channel, trend)    │  │  │
│  │  │  - aiApi.ts      (generateReport, chat)        │  │  │
│  │  │  - settingsApi.ts (users, store, config)       │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    Util Layer                         │  │
│  │  lib/utils.ts    (cn, formatDate, formatNumber...)   │  │
│  │  lib/constants.ts (车型列表, 渠道列表, 状态枚举...)    │  │
│  │  lib/validators.ts (Zod schemas for forms)           │  │
│  │  lib/permissions.ts (role-based checks)              │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 2.2 路由设计

| 路由 | 页面 | 布局 | 权限 | SSR/CSR |
|------|------|------|------|---------|
| `/login` | 登录页 | AuthLayout | 公开 | CSR |
| `/dashboard` | 首页看板 | AppLayout | 所有角色 | CSR (实时数据) |
| `/data-entry` | 数据填报 | AppLayout | 所有角色 | CSR |
| `/customers` | 客户管理 | AppLayout | 所有角色 | CSR |
| `/customers/[id]` | 客户详情 | AppLayout | 所有角色 | CSR |
| `/analytics` | 销售分析 | AppLayout | admin, manager | CSR |
| `/ai-assistant` | AI助手 | AppLayout | admin, manager | CSR |
| `/settings` | 系统设置 | AppLayout | admin | CSR |
| `/settings/users` | 用户管理 | AppLayout | admin | CSR |
| `/settings/store` | 门店信息 | AppLayout | admin | CSR |
| `/settings/vehicles` | 车型管理 | AppLayout | admin | CSR |
| `/settings/config` | 系统配置 | AppLayout | admin | CSR |

**路由守卫逻辑**：
- 未登录访问任何页面 → 重定向到 `/login`
- 已登录访问 `/login` → 重定向到 `/dashboard`
- 无权限访问受保护页面 → 显示403页面
- Token过期 → 自动刷新或重定向到 `/login`

## 2.3 状态管理设计

### 全局 Store 划分

```
authStore:
  - user: { id, name, role, storeId } | null
  - token: string | null
  - isAuthenticated: boolean
  - login(credentials) → Promise<void>
  - logout() → void
  - refreshToken() → Promise<void>

dataEntryStore:
  - todayData: DailyData | null       (当前用户的今日数据)
  - submissionStatus: 'idle' | 'submitted' | 'locked' | 'rejected'
  - submitData(data) → Promise<void>
  - updateData(data) → Promise<void>
  - fetchTodayStatus() → Promise<void>

dashboardStore:
  - summary: DashboardSummary | null   (指标卡片数据)
  - trend: TrendData[]               (近7天趋势)
  - ranking: SalesRanking[]          (销售排名)
  - overdueFollowups: OverdueCustomer[]
  - timeFilter: 'today' | 'week' | 'month' | 'custom'
  - fetchDashboard(filter) → Promise<void>

customerStore:
  - customers: Customer[]
  - total: number
  - filters: CustomerFilters
  - pagination: { page, pageSize }
  - fetchCustomers(filters, pagination) → Promise<void>
  - addCustomer(data) → Promise<void>
  - updateCustomer(id, data) → Promise<void>
  - addFollowup(id, record) → Promise<void>

analyticsStore:
  - funnelData: FunnelData | null
  - channelData: ChannelData[]
  - comparisonData: SalesComparison[]
  - weeklyTrend: WeeklyTrendData[]
  - topConverters: RankingItem[]
  - timeRange: { start, end }
  - fetchAnalytics(timeRange) → Promise<void>

aiStore:
  - messages: ChatMessage[]           (对话历史)
  - isGenerating: boolean
  - generatedReport: string | null
  - suggestions: Suggestion[]
  - sendMessage(text) → Promise<void>
  - generateReport() → Promise<void>
  - getSuggestions() → Promise<void>
```

### 状态持久化

```
Zustand + persist middleware:
  - authStore → localStorage (token + user info)
  - uiStore   → localStorage (sidebar collapsed, theme)
  - 其他Store → 不持久化，每次页面加载重新请求
```

## 2.4 API层设计

```typescript
// lib/api/client.ts —— 统一的Axios实例
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// 请求拦截器：自动附加JWT
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 响应拦截器：统一错误处理
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)
```

## 2.5 关键组件树

```
AppLayout
├── Sidebar
│   ├── Logo + AppName
│   ├── NavItem (看板 /dashboard)
│   ├── NavItem (数据填报 /data-entry)
│   ├── NavItem (客户管理 /customers)
│   ├── NavItem (销售分析 /analytics)         [admin/manager only]
│   ├── NavItem (AI助手 /ai-assistant)        [admin/manager only]
│   └── NavItem (设置 /settings)              [admin only]
├── Header
│   ├── Breadcrumb
│   ├── NotificationBell (逾期提醒/系统通知)
│   └── UserDropdown (头像/姓名/退出)
└── Main
    └── {children} (page content)

DashboardPage
├── TimeFilterBar
├── MetricCardGrid
│   └── MetricCard × 4 (进店/试驾/订单/交付)
├── TrendChart (ECharts折线图)
├── SalesRankingTable (TanStack Table)
├── OverdueFollowupList
└── ConversionFunnelMini (ECharts漏斗图)

DataEntryPage
├── DataEntryForm
│   ├── NumberField (接待组数)
│   ├── NumberField (试驾次数)
│   ├── NumberField (订单数)
│   ├── NumberField (交付数)
│   ├── TextareaField (备注)
│   └── SubmitButton / EditButton
├── SubmissionStatusBadge
└── QuickCustomerForm (P1)

AIAssistantPage
├── AIFunctionMenu (左侧功能列表)
│   ├── MenuItem (日报生成)
│   ├── MenuItem (运营建议)
│   ├── MenuItem (智能问答)
│   └── MenuItem (数据解读)
└── ChatPanel (右侧对话区)
    ├── MessageList
    │   └── MessageBubble × N
    ├── ReportCard (特殊消息：日报卡片)
    └── ChatInput
```

---

# 3. 后端架构

## 3.1 分层架构

```
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI Application                       │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   Router Layer                        │  │
│  │  /api/v1/auth/        → auth_router                   │  │
│  │  /api/v1/dashboard/   → dashboard_router              │  │
│  │  /api/v1/daily-data/  → daily_data_router             │  │
│  │  /api/v1/customers/   → customer_router               │  │
│  │  /api/v1/analytics/   → analytics_router              │  │
│  │  /api/v1/ai/          → ai_router                     │  │
│  │  /api/v1/settings/    → settings_router               │  │
│  │  /api/v1/exports/     → export_router                 │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │                  Dependency Layer                      │  │
│  │  get_current_user  (JWT解析 + 用户查询)                │  │
│  │  require_role      (RBAC角色检查)                      │  │
│  │  get_db_session    (数据库会话)                        │  │
│  │  get_ai_provider   (AI Provider注入)                   │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │                   Service Layer                       │  │
│  │  services/auth_service.py         (登录/注册/JWT)     │  │
│  │  services/dashboard_service.py    (看板聚合)          │  │
│  │  services/daily_data_service.py   (日数据CRUD)        │  │
│  │  services/customer_service.py     (客户管理)          │  │
│  │  services/analytics_service.py    (数据分析+Pandas)   │  │
│  │  services/ai_service.py           (AI调度)            │  │
│  │  services/report_service.py       (报表生成)          │  │
│  │  services/settings_service.py     (配置管理)          │  │
│  │  services/export_service.py       (Excel/PDF导出)     │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │                  Repository Layer                     │  │
│  │  repositories/user_repo.py                            │  │
│  │  repositories/daily_data_repo.py                      │  │
│  │  repositories/customer_repo.py                        │  │
│  │  repositories/analytics_repo.py  (复杂SQL聚合查询)    │  │
│  │  repositories/settings_repo.py                        │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │                    Model Layer                         │  │
│  │  models/user.py          (User SQLAlchemy Model)      │  │
│  │  models/daily_data.py    (DailyData Model)            │  │
│  │  models/customer.py      (Customer Model)             │  │
│  │  models/customer_log.py  (CustomerLog Model)          │  │
│  │  models/store.py         (Store Model)                │  │
│  │  models/vehicle_model.py (VehicleModel Model)         │  │
│  │  models/setting.py       (Setting K-V Model)          │  │
│  │  models/ai_log.py        (AILog Model)                │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │                   Schema Layer                         │  │
│  │  schemas/user.py         (Pydantic请求/响应模型)      │  │
│  │  schemas/daily_data.py                                │  │
│  │  schemas/customer.py                                  │  │
│  │  schemas/dashboard.py                                 │  │
│  │  schemas/analytics.py                                 │  │
│  │  schemas/ai.py                                        │  │
│  │  schemas/common.py      (分页/错误响应等通用模型)      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    Core Layer                         │  │
│  │  core/config.py        (Settings from env vars)      │  │
│  │  core/database.py      (SQLAlchemy engine + session) │  │
│  │  core/security.py      (JWT encode/decode, hash pw)  │  │
│  │  core/exceptions.py    (自定义异常类)                 │  │
│  │  core/dependencies.py  (FastAPI依赖注入)              │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    AI Layer                           │  │
│  │  ai/base.py           (Abstract AIProvider)           │  │
│  │  ai/openai_provider.py (OpenAI实现)                   │  │
│  │  ai/claude_provider.py (Claude实现，后续)              │  │
│  │  ai/prompts/           (Prompt模板)                   │  │
│  │  ai/rag.py             (RAG数据检索)                  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 3.2 API端点设计

### 3.2.1 认证模块 `/api/v1/auth`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/auth/login` | 用户登录，返回JWT | 公开 |
| POST | `/auth/logout` | 用户登出（前端清除Token） | 登录用户 |
| GET | `/auth/me` | 获取当前用户信息 | 登录用户 |
| PUT | `/auth/change-password` | 修改密码 | 登录用户 |

### 3.2.2 日数据模块 `/api/v1/daily-data`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/daily-data/today` | 获取当前用户今日数据 | sales+ |
| POST | `/daily-data` | 提交今日数据 | sales+ |
| PUT | `/daily-data/{id}` | 修改今日数据（限时） | sales+ (本人) |
| GET | `/daily-data/summary` | 获取汇总数据（可按日期筛选） | manager+ |
| GET | `/daily-data/status` | 获取全员填报状态（谁填了谁没填） | manager+ |
| PUT | `/daily-data/{id}/review` | 审核/打回数据 | admin |
| GET | `/daily-data/export` | 导出日数据为Excel | manager+ |

### 3.2.3 看板模块 `/api/v1/dashboard`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/dashboard/summary` | 看板核心指标 | 登录用户（自动过滤数据范围） |
| GET | `/dashboard/trend` | 近N天趋势数据 | 登录用户 |
| GET | `/dashboard/ranking` | 销售排名 | 登录用户 |
| GET | `/dashboard/overdue` | 逾期跟进客户列表 | 登录用户 |
| GET | `/dashboard/funnel` | 转化漏斗数据 | manager+ |

### 3.2.4 客户模块 `/api/v1/customers`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/customers` | 客户列表（分页+筛选+搜索） | 登录用户 |
| GET | `/customers/{id}` | 客户详情 | 登录用户（管理员看全部，销售看自己的） |
| POST | `/customers` | 新增客户 | sales+ |
| PUT | `/customers/{id}` | 更新客户信息 | sales+ (本人或admin) |
| POST | `/customers/{id}/followups` | 新增跟进记录 | sales+ (本人或admin) |
| GET | `/customers/{id}/followups` | 查看跟进记录列表 | 登录用户 |
| PUT | `/customers/{id}/status` | 更改客户状态 | sales+ (本人或admin) |
| DELETE | `/customers/{id}` | 软删除客户 | admin |
| POST | `/customers/batch-assign` | 批量分配客户给销售 | admin |
| GET | `/customers/export` | 导出客户列表为Excel | manager+ |

### 3.2.5 分析模块 `/api/v1/analytics`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/analytics/funnel` | 转化漏斗数据 | manager+ |
| GET | `/analytics/channel` | 渠道来源分析 | manager+ |
| GET | `/analytics/comparison` | 销售顾问业绩对比 | manager+ |
| GET | `/analytics/trend-weekly` | 周度趋势数据 | manager+ |
| GET | `/analytics/top-converters` | 最高转化率排行 | manager+ |
| GET | `/analytics/kpi-progress` | KPI达成进度 | manager+ |
| GET | `/analytics/export` | 导出分析报表 | manager+ |

### 3.2.6 AI模块 `/api/v1/ai`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/ai/generate-report` | 生成日报 | manager+ |
| POST | `/ai/suggestions` | 生成运营建议 | manager+ |
| POST | `/ai/chat` | 智能问答（多轮对话） | manager+ |
| POST | `/ai/analyze-excel` | 上传Excel做数据解读 | manager+ |
| GET | `/ai/report-history` | 日报生成历史 | manager+ |

### 3.2.7 设置模块 `/api/v1/settings`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET/POST/PUT/DELETE | `/settings/users` | 用户CRUD | admin |
| PUT | `/settings/users/{id}/reset-password` | 重置用户密码 | admin |
| GET/PUT | `/settings/store` | 门店信息 | admin |
| GET/POST/PUT/DELETE | `/settings/vehicles` | 车型管理 | admin |
| GET/PUT | `/settings/config` | 系统配置 | admin |
| GET | `/settings/about` | 系统信息 | admin |

### 3.2.8 导出模块 `/api/v1/exports`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/exports/daily-data` | 导出日数据Excel | manager+ |
| GET | `/exports/customers` | 导出客户列表Excel | manager+ |
| GET | `/exports/report-pdf` | 导出日报PDF | manager+ |
| GET | `/exports/backup` | 全量数据备份 | admin |

## 3.3 API统一响应格式

```json
// 成功响应
{
  "code": 200,
  "message": "success",
  "data": { ... }
}

// 列表响应（带分页）
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [ ... ],
    "total": 128,
    "page": 1,
    "page_size": 10
  }
}

// 错误响应
{
  "code": 422,
  "message": "Validation Error",
  "detail": [
    { "field": "test_drive_count", "error": "试驾次数不能超过接待组数" }
  ]
}
```

## 3.4 中间件执行顺序

```
Request
  → CORS Middleware (允许前端域名)
  → Rate Limit Middleware (全局100次/分钟，AI 5次/分钟)
  → Authentication Middleware (JWT Token验证)
  → RBAC Middleware (角色权限检查)
  → Request Logging Middleware
  → Router → Service → Repository → Database
  → Response
```

---

# 4. 数据库设计

## 4.1 ER图（实体关系）

```
┌──────────┐       ┌──────────────┐       ┌──────────────┐
│  users   │       │  daily_data  │       │  customers   │
├──────────┤       ├──────────────┤       ├──────────────┤
│ id (PK)  │──┐    │ id (PK)      │       │ id (PK)      │
│ name     │  │    │ user_id (FK) │◄──┐   │ name         │
│ employee │  │    │ date         │   │   │ phone        │
│ _id      │  │    │ store_visit  │   │   │ vehicle_id   │──┐
│ phone    │  │    │ test_drive   │   │   │ source       │  │
│ password │  │    │ orders       │   │   │ level        │  │
│ role     │  ├───►│ deliveries   │   │   │ status       │  │
│ store_id │  │    │ notes        │   │   │ assigned_to  │──┘
│ is_active│  │    │ status       │   │   │ (FK→users)   │
│ created  │  │    │ reviewed_by  │───┘   │ first_contact│
│ _at      │  │    │ created_at   │       │ last_followup│
└──────────┘  │    └──────────────┘       │ next_followup│
              │                           │ test_drive_at│
              │    ┌──────────────┐       │ order_at     │
              │    │customer_logs │       │ delivery_at  │
              │    ├──────────────┤       │ notes        │
              │    │ id (PK)      │       │ is_deleted   │
              │    │ customer_id  │──┐    │ created_at   │
              │    │ (FK)         │  │    └──────┬───────┘
              │    │ user_id(FK)  │──┤           │
              │    │ type         │  │           │
              │    │ content      │  │    ┌──────┴──────────┐
              │    │ next_follow  │  │    │ vehicle_models  │
              │    │ up_at        │  │    ├─────────────────┤
              │    │ created_at   │  │    │ id (PK)         │
              │    └──────────────┘  │    │ name            │
              │                     │    │ code            │
              │                     ├────│ price_range_min │
              │                     │    │ price_range_max │
              │                     │    │ is_active       │
              │                     │    └─────────────────┘
              │                     │
┌──────────┐  │    ┌──────────────┐ │    ┌──────────────┐
│  stores  │  │    │  ai_logs     │ │    │  settings    │
├──────────┤  │    ├──────────────┤ │    ├──────────────┤
│ id (PK)  │──┘    │ id (PK)      │ │    │ id (PK)      │
│ name     │       │ user_id (FK) │─┘    │ key          │
│ code     │       │ type         │      │ value        │
│ address  │       │ prompt       │      │ updated_at   │
│ phone    │       │ response     │      └──────────────┘
│ open_time│       │ tokens_used  │
│ close_t  │       │ created_at   │
│ created  │       └──────────────┘
│ _at      │
└──────────┘
```

## 4.2 表结构详细设计

### 4.2.1 users（用户表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 用户ID |
| name | VARCHAR(50) | NOT NULL | 用户姓名 |
| employee_id | VARCHAR(20) | UNIQUE, NOT NULL | 工号 |
| phone | VARCHAR(20) | UNIQUE | 手机号 |
| password_hash | VARCHAR(255) | NOT NULL | bcrypt哈希密码 |
| role | VARCHAR(20) | NOT NULL, CHECK IN ('admin','manager','sales') | 角色 |
| store_id | INTEGER | FK → stores.id | 所属门店 |
| is_active | BOOLEAN | DEFAULT TRUE | 是否启用 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |
| updated_at | DATETIME | ON UPDATE NOW | 更新时间 |

### 4.2.2 daily_data（日销售数据表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 记录ID |
| user_id | INTEGER | FK → users.id, NOT NULL | 销售顾问 |
| date | DATE | NOT NULL | 数据日期 |
| store_visits | INTEGER | NOT NULL, CHECK(>=0, <=50) | 客户接待组数 |
| test_drives | INTEGER | NOT NULL, CHECK(>=0, <=20) | 试驾次数 |
| orders | INTEGER | NOT NULL, CHECK(>=0, <=20) | 订单数 |
| deliveries | INTEGER | DEFAULT 0, CHECK(>=0) | 交付数 |
| notes | TEXT | | 备注（≤500字） |
| status | VARCHAR(20) | DEFAULT 'submitted', CHECK IN ('submitted','reviewed','rejected','locked') | 状态 |
| reviewed_by | INTEGER | FK → users.id | 审核人 |
| review_note | TEXT | | 审核备注/打回原因 |
| created_at | DATETIME | DEFAULT NOW | 提交时间 |
| updated_at | DATETIME | | 更新时间 |

**唯一约束**：`(user_id, date)` —— 同一人同一天只能有一条记录。

### 4.2.3 customers（客户表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 客户ID |
| name | VARCHAR(50) | NOT NULL | 客户姓名 |
| phone | VARCHAR(15) | NOT NULL | 手机号 |
| gender | VARCHAR(10) | | 性别 |
| vehicle_id | INTEGER | FK → vehicle_models.id | 意向车型 |
| budget_min | DECIMAL(10,2) | | 预算下界 |
| budget_max | DECIMAL(10,2) | | 预算上界 |
| source | VARCHAR(30) | NOT NULL, CHECK IN ('walk_in','online_leads','referral','event','other') | 来源渠道 |
| level | CHAR(1) | DEFAULT 'B', CHECK IN ('A','B','C') | 意向等级 |
| status | VARCHAR(20) | DEFAULT 'new_lead', CHECK IN ('new_lead','contacted','interested','test_driven','ordered','delivered','lost') | 客户状态 |
| assigned_to | INTEGER | FK → users.id, NOT NULL | 负责销售顾问 |
| first_contact_at | DATETIME | | 首次接触时间 |
| last_followup_at | DATETIME | | 最后跟进时间 |
| next_followup_at | DATETIME | | 下次跟进时间 |
| test_drive_at | DATETIME | | 试驾时间 |
| order_at | DATETIME | | 下单时间 |
| delivery_at | DATETIME | | 交付时间 |
| notes | TEXT | | 备注 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 软删除标记 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |
| updated_at | DATETIME | | 更新时间 |

### 4.2.4 customer_logs（客户跟进记录表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 记录ID |
| customer_id | INTEGER | FK → customers.id, NOT NULL | 所属客户 |
| user_id | INTEGER | FK → users.id, NOT NULL | 跟进人 |
| contact_type | VARCHAR(20) | NOT NULL, CHECK IN ('phone','wechat','in_store','test_drive','other') | 跟进方式 |
| content | TEXT | NOT NULL | 跟进内容摘要 |
| next_followup_at | DATETIME | | 设定的下次跟进时间 |
| created_at | DATETIME | DEFAULT NOW | 跟进时间 |

### 4.2.5 stores（门店表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 门店ID |
| name | VARCHAR(100) | NOT NULL | 门店名称 |
| code | VARCHAR(20) | UNIQUE, NOT NULL | 门店编码 |
| address | VARCHAR(255) | | 门店地址 |
| phone | VARCHAR(20) | | 门店电话 |
| open_time | TIME | DEFAULT '09:00' | 开始营业时间 |
| close_time | TIME | DEFAULT '18:00' | 结束营业时间 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

### 4.2.6 vehicle_models（车型表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 车型ID |
| name | VARCHAR(100) | NOT NULL | 车型名称（如"ES6"） |
| code | VARCHAR(30) | UNIQUE, NOT NULL | 车型编码 |
| category | VARCHAR(30) | | 车型分类（SUV/轿车/MPV） |
| price_min | DECIMAL(10,2) | | 最低售价（万元） |
| price_max | DECIMAL(10,2) | | 最高售价（万元） |
| is_active | BOOLEAN | DEFAULT TRUE | 是否在售 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

### 4.2.7 ai_logs（AI调用日志表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 日志ID |
| user_id | INTEGER | FK → users.id | 调用用户 |
| type | VARCHAR(30) | NOT NULL, CHECK IN ('report','suggestion','chat','excel_analysis') | AI功能类型 |
| prompt | TEXT | | 完整Prompt（脱敏后） |
| response | TEXT | | AI返回内容 |
| model | VARCHAR(50) | | 使用的模型 |
| tokens_used | INTEGER | | 消耗的Token数 |
| latency_ms | INTEGER | | 响应延迟（毫秒） |
| is_error | BOOLEAN | DEFAULT FALSE | 是否出错 |
| error_message | TEXT | | 错误信息 |
| created_at | DATETIME | DEFAULT NOW | 调用时间 |

### 4.2.8 settings（系统配置表）

| 列名 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | 配置ID |
| key | VARCHAR(100) | UNIQUE, NOT NULL | 配置键 |
| value | TEXT | NOT NULL | 配置值 |
| description | VARCHAR(255) | | 配置说明 |
| updated_at | DATETIME | DEFAULT NOW | 更新时间 |

**预置配置项**：

| key | 默认value | 说明 |
|-----|----------|------|
| `submission_deadline` | `"18:00"` | 每日填报截止时间 |
| `modification_lock_minutes` | `"30"` | 提交后修改锁定时长（分钟） |
| `overdue_threshold_hours` | `"48"` | 客户跟进逾期阈值（小时） |
| `data_retention_days` | `"365"` | 数据保留天数 |
| `anomaly_detection_std` | `"3"` | 异常检测标准差倍数 |
| `ai_provider` | `"openai"` | AI提供商 |
| `ai_model` | `"gpt-4o"` | AI模型名称 |
| `ai_api_key` | `""` | AI API密钥（加密存储） |
| `daily_report_time` | `"18:30"` | 日报自动生成时间 |
| `system_timezone` | `"Asia/Shanghai"` | 系统时区 |

## 4.3 关键索引设计

| 表 | 索引 | 类型 | 用途 |
|------|------|------|------|
| daily_data | `idx_daily_data_date` | B-tree | 按日期查询汇总 |
| daily_data | `idx_daily_data_user_date` | UNIQUE | 唯一约束 |
| daily_data | `idx_daily_data_status` | B-tree | 按状态筛选 |
| customers | `idx_customers_assigned_to` | B-tree | 按销售查询 |
| customers | `idx_customers_status` | B-tree | 按状态筛选 |
| customers | `idx_customers_next_followup` | B-tree | 逾期客户查询 |
| customers | `idx_customers_phone` | B-tree | 手机号搜索与去重 |
| customer_logs | `idx_logs_customer_id` | B-tree | 按客户查跟进 |
| users | `idx_users_employee_id` | UNIQUE | 工号唯一 |
| users | `idx_users_role` | B-tree | 按角色筛选 |

---

# 5. AI模块架构

## 5.1 Provider模式设计

```
                    ┌───────────────────────┐
                    │   AIProvider          │
                    │   (Abstract Class)    │
                    ├───────────────────────┤
                    │ + generate(prompt,    │
                    │     messages,         │
                    │     max_tokens,       │
                    │     temperature)      │
                    │   → AIResponse       │
                    └──────────┬────────────┘
                               │
               ┌───────────────┼───────────────┐
               │               │               │
               ↓               ↓               ↓
    ┌──────────────────┐ ┌──────────────┐ ┌──────────────┐
    │ OpenAIProvider   │ │ClaudeProvider│ │(Future...)   │
    ├──────────────────┤ ├──────────────┤ ├──────────────┤
    │ model: gpt-4o    │ │model: claude │ │              │
    │ client: openai   │ │-sonnet-4-6   │ │              │
    │                  │ │client:       │ │              │
    │                  │ │anthropic     │ │              │
    └──────────────────┘ └──────────────┘ └──────────────┘
```

**配置切换**：通过 settings 表中的 `ai_provider` 和 `ai_model` 配置项在运行时选择Provider，无需修改代码。

## 5.2 AI调用流程

```
┌──────────────────────────────────────────────────────────┐
│                    AI Service Flow                       │
│                                                          │
│  ① Service接收请求                                       │
│     ↓                                                    │
│  ② 查询相关数据（SQLite）                                 │
│     ↓                                                    │
│  ③ 数据脱敏处理（姓名→王**，手机→138****）               │
│     ↓                                                    │
│  ④ 选择Prompt模板（日报/建议/问答/解读）                  │
│     ↓                                                    │
│  ⑤ 注入数据到Prompt模板                                  │
│     ↓                                                    │
│  ⑥ 调用AIProvider.generate()                            │
│     ↓                                                    │
│  ⑦ 解析AI返回内容                                       │
│     ├── 成功 → 格式化为前端可用结构                      │
│     ├── 超时 → 返回超时错误 + 重试建议                   │
│     └── 格式错误 → 重试一次 / 返回降级文本               │
│     ↓                                                    │
│  ⑧ 记录AI调用日志（ai_logs表）                           │
│     ↓                                                    │
│  ⑨ 返回结果给前端                                        │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

## 5.3 智能问答RAG架构

```
用户输入问题: "上周试驾转化率是多少？"
        │
        ↓
┌──────────────────┐
│  意图解析 (LLM)   │  ← 判断问题类型 + 提取查询参数
│                  │    输出: {intent: "metric_query",
│                  │           metric: "test_drive_cvr",
│                  │           time_range: "last_week"}
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│  SQL生成 (LLM)    │  ← 根据意图生成SQL
│                  │    输出: SELECT COUNT(...) ...
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│  数据库查询       │  ← 执行SQL，获取真实数据
│                  │    输出: {cvr: 0.35}
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│  回答生成 (LLM)   │  ← 问题 + 数据 → 自然语言回答
│                  │    "上周（7/22-7/26）试驾转化率为35%，
│                  │     较前一周提升3个百分点..."
└──────────────────┘
```

## 5.4 Prompt模板管理

```
ai/prompts/
├── __init__.py
├── base.py              # PromptTemplate基类
├── daily_report.py      # 日报生成Prompt模板
├── suggestions.py       # 运营建议Prompt模板
├── intent_parser.py     # 意图解析Prompt模板
├── sql_generator.py     # SQL生成Prompt模板
├── answer_generator.py  # 回答生成Prompt模板
└── excel_analyzer.py    # Excel数据解读Prompt模板
```

每个Prompt模板包含：
- System Prompt（角色设定 + 输出格式要求）
- User Prompt模板（带 `{变量}` 占位符）
- 输出格式定义（Markdown结构 / JSON Schema）

---

# 6. 安全架构

## 6.1 认证流程

```
┌──────────┐         ┌──────────────┐         ┌──────────┐
│  Browser  │         │   FastAPI    │         │  SQLite  │
└────┬─────┘         └──────┬───────┘         └────┬─────┘
     │                      │                      │
     │  POST /auth/login    │                      │
     │  {employee_id, pw}   │                      │
     │─────────────────────►│                      │
     │                      │  SELECT user         │
     │                      │  WHERE employee_id   │
     │                      │─────────────────────►│
     │                      │                      │
     │                      │  user + password_hash│
     │                      │◄─────────────────────│
     │                      │                      │
     │                      │  bcrypt.verify(pw, hash)
     │                      │  ↓ 匹配               │
     │                      │  JWT.encode({         │
     │                      │    sub: user.id,      │
     │                      │    role: user.role,   │
     │                      │    store_id: store.id,│
     │                      │    exp: now + 24h     │
     │                      │  })                   │
     │                      │                      │
     │  {access_token}      │                      │
     │◄─────────────────────│                      │
     │                      │                      │
     │  后续请求携带         │                      │
     │  Authorization:      │                      │
     │  Bearer <token>      │                      │
     │─────────────────────►│  JWT.decode()        │
     │                      │  → 验证签名+过期时间   │
     │                      │  → 提取user_id+role   │
```

## 6.2 RBAC实现

```python
# core/dependencies.py

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """解析JWT → 查询用户 → 返回User对象"""
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401)
    return user

def require_role(*allowed_roles: str):
    """角色检查依赖——只有指定角色才能访问"""
    async def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="权限不足")
        return current_user
    return role_checker

# 使用示例
@router.get("/analytics/funnel")
async def get_funnel(
    current_user: User = Depends(require_role("admin", "manager"))
):
    ...
```

## 6.3 数据权限过滤

```python
# 在 Service 层根据角色过滤数据

def filter_by_role(query, user: User, model):
    """根据用户角色自动添加数据过滤条件"""
    if user.role == "admin" or user.role == "manager":
        return query  # 全量数据
    elif user.role == "sales":
        # 销售顾问只能看自己的数据
        if hasattr(model, 'user_id'):
            return query.filter(model.user_id == user.id)
        elif hasattr(model, 'assigned_to'):
            return query.filter(model.assigned_to == user.id)
    return query
```

## 6.4 其他安全措施

| 措施 | 实现方式 |
|------|---------|
| 密码哈希 | bcrypt + salt (passlib) |
| CORS | 白名单允许的域名（env配置） |
| Rate Limiting | slowapi库，全局100次/分钟，AI 5次/分钟/用户 |
| SQL注入防护 | SQLAlchemy参数化查询（ORM自动防注入） |
| XSS防护 | React默认转义 + Content-Security-Policy头 |
| CSRF防护 | SameSite=Strict Cookie + Token in Header（非Cookie） |
| 数据脱敏 | 发送给AI前脱敏姓名和手机号 |
| 日志安全 | 不记录密码、Token等敏感信息 |
| API Key加密 | settings表中的ai_api_key使用Fernet对称加密存储 |

---

# 7. 部署架构

## 7.1 开发环境

```
┌─────────────────────────────────────────────┐
│              开发机器 (Windows/Mac)           │
│                                             │
│  ┌─────────────────┐  ┌─────────────────┐  │
│  │ Next.js Dev      │  │ FastAPI Dev      │  │
│  │ localhost:3000   │  │ localhost:8000   │  │
│  │ (HMR + Turbopack)│  │ (uvicorn --relod)│  │
│  └─────────────────┘  └────────┬────────┘  │
│                                │            │
│                       ┌────────┴────────┐   │
│                       │  SQLite (.db)   │   │
│                       └─────────────────┘   │
└─────────────────────────────────────────────┘
```

## 7.2 生产环境

```
┌─────────────────────────────────────────────────────────┐
│                      用户浏览器                           │
└─────────────────────┬───────────────────────────────────┘
                      │ HTTPS
                      ↓
┌─────────────────────────────────────────────────────────┐
│              Vercel (前端托管)                            │
│  - Next.js 静态导出 / SSR                               │
│  - 自动 HTTPS + CDN                                     │
│  - 环境变量管理                                          │
│  - 域名绑定                                              │
└─────────────────────┬───────────────────────────────────┘
                      │ HTTPS (API Calls)
                      ↓
┌─────────────────────────────────────────────────────────┐
│              Render (后端托管)                            │
│  - FastAPI + Uvicorn                                    │
│  - Python 3.11+ 运行环境                                 │
│  - 持久化磁盘（SQLite文件存储）                           │
│  - 环境变量：DATABASE_URL, OPENAI_API_KEY, SECRET_KEY    │
│  - 健康检查端点：GET /api/v1/health                      │
└─────────────────────────────────────────────────────────┘
```

## 7.3 Docker部署（备选方案）

```yaml
# docker-compose.yml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=sqlite:///./data/app.db
      - SECRET_KEY=${SECRET_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    volumes:
      - ./data:/app/data
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8000/api/v1
    depends_on:
      - backend
    restart: unless-stopped
```

## 7.4 数据库备份策略

```
SQLite文件位置: /app/data/app.db
备份方式: 定时复制 .db 文件
备份频率: 每日自动备份（Vercel/Render可能不持久的解决方案）
迁移方案: v2.0迁移至PostgreSQL时使用Alembic进行Schema迁移
```

---

# 8. 项目目录结构

## 8.1 前端项目结构

```
frontend/
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
├── .env.local.example
├── public/
│   ├── favicon.ico
│   └── logo.svg
└── src/
    ├── app/                          # Next.js App Router
    │   ├── layout.tsx                # RootLayout (Providers)
    │   ├── page.tsx                  # 重定向到 /dashboard
    │   ├── globals.css               # Tailwind + 全局样式
    │   ├── (auth)/
    │   │   └── login/
    │   │       └── page.tsx
    │   └── (app)/                    # 需要认证的页面组
    │       ├── layout.tsx            # AppLayout (Sidebar + Header)
    │       ├── dashboard/
    │       │   └── page.tsx
    │       ├── data-entry/
    │       │   └── page.tsx
    │       ├── customers/
    │       │   ├── page.tsx
    │       │   └── [id]/
    │       │       └── page.tsx
    │       ├── analytics/
    │       │   └── page.tsx
    │       ├── ai-assistant/
    │       │   └── page.tsx
    │       └── settings/
    │           ├── page.tsx
    │           ├── users/
    │           │   └── page.tsx
    │           ├── store/
    │           │   └── page.tsx
    │           ├── vehicles/
    │           │   └── page.tsx
    │           └── config/
    │               └── page.tsx
    ├── components/
    │   ├── ui/                       # shadcn/ui 基础组件
    │   │   ├── button.tsx
    │   │   ├── input.tsx
    │   │   ├── dialog.tsx
    │   │   ├── form.tsx
    │   │   ├── select.tsx
    │   │   ├── table.tsx
    │   │   ├── card.tsx
    │   │   ├── badge.tsx
    │   │   ├── skeleton.tsx
    │   │   ├── toast.tsx
    │   │   ├── dropdown-menu.tsx
    │   │   ├── breadcrumb.tsx
    │   │   ├── date-picker.tsx
    │   │   └── ...
    │   ├── charts/                   # ECharts 图表组件
    │   │   ├── line-chart.tsx
    │   │   ├── bar-chart.tsx
    │   │   ├── pie-chart.tsx
    │   │   └── funnel-chart.tsx
    │   ├── tables/                   # 表格组件
    │   │   ├── data-table.tsx        # 通用表格（排序+分页）
    │   │   └── filter-bar.tsx        # 筛选条件栏
    │   ├── features/                 # 业务功能组件
    │   │   ├── dashboard/
    │   │   │   ├── metric-card.tsx
    │   │   │   ├── trend-chart.tsx
    │   │   │   ├── sales-ranking.tsx
    │   │   │   ├── overdue-followups.tsx
    │   │   │   └── time-filter-bar.tsx
    │   │   ├── data-entry/
    │   │   │   ├── data-entry-form.tsx
    │   │   │   ├── submission-status.tsx
    │   │   │   └── quick-customer-form.tsx
    │   │   ├── customers/
    │   │   │   ├── customer-table.tsx
    │   │   │   ├── customer-detail-panel.tsx
    │   │   │   ├── followup-form.tsx
    │   │   │   └── customer-filter-bar.tsx
    │   │   ├── analytics/
    │   │   │   ├── funnel-section.tsx
    │   │   │   ├── channel-pie.tsx
    │   │   │   ├── comparison-chart.tsx
    │   │   │   └── trend-section.tsx
    │   │   ├── ai/
    │   │   │   ├── ai-chat-panel.tsx
    │   │   │   ├── ai-function-menu.tsx
    │   │   │   ├── report-card.tsx
    │   │   │   └── suggestion-list.tsx
    │   │   └── settings/
    │   │       ├── user-management.tsx
    │   │       ├── store-info-form.tsx
    │   │       ├── vehicle-management.tsx
    │   │       └── system-config-form.tsx
    │   └── layout/
    │       ├── sidebar.tsx
    │       ├── header.tsx
    │       └── app-layout.tsx
    ├── stores/                       # Zustand状态管理
    │   ├── auth-store.ts
    │   ├── dashboard-store.ts
    │   ├── data-entry-store.ts
    │   ├── customer-store.ts
    │   ├── analytics-store.ts
    │   ├── ai-store.ts
    │   └── ui-store.ts
    ├── api/                          # API服务层
    │   ├── client.ts                 # Axios实例+拦截器
    │   ├── auth-api.ts
    │   ├── dashboard-api.ts
    │   ├── data-entry-api.ts
    │   ├── customer-api.ts
    │   ├── analytics-api.ts
    │   ├── ai-api.ts
    │   └── settings-api.ts
    ├── lib/                          # 工具函数
    │   ├── utils.ts                  # cn(), formatDate(), formatNumber()
    │   ├── constants.ts              # 枚举值、选项列表
    │   ├── validators.ts             # Zod表单校验Schema
    │   └── permissions.ts            # 角色权限判断函数
    └── types/                        # TypeScript类型定义
        ├── user.ts
        ├── daily-data.ts
        ├── customer.ts
        ├── dashboard.ts
        ├── analytics.ts
        ├── ai.ts
        └── common.ts
```

## 8.2 后端项目结构

```
backend/
├── requirements.txt
├── pyproject.toml
├── .env.example
├── Dockerfile
├── alembic.ini                     # 数据库迁移（v2.0时启用）
├── data/
│   └── .gitkeep                    # SQLite数据库文件目录
└── app/
    ├── main.py                     # FastAPI入口 + 路由注册 + 中间件
    ├── core/
    │   ├── __init__.py
    │   ├── config.py               # Settings类 (pydantic-settings)
    │   ├── database.py             # SQLAlchemy引擎 + Session工厂
    │   ├── security.py             # JWT签发/验证 + 密码哈希
    │   ├── exceptions.py           # 自定义异常 (AppException)
    │   └── dependencies.py         # FastAPI依赖注入 (get_current_user等)
    ├── models/
    │   ├── __init__.py             # 导入所有Model，方便alembic发现
    │   ├── base.py                 # SQLAlchemy Base
    │   ├── user.py
    │   ├── daily_data.py
    │   ├── customer.py
    │   ├── customer_log.py
    │   ├── store.py
    │   ├── vehicle_model.py
    │   ├── ai_log.py
    │   └── setting.py
    ├── schemas/
    │   ├── __init__.py
    │   ├── common.py               # PaginatedResponse, ErrorResponse
    │   ├── user.py
    │   ├── daily_data.py
    │   ├── customer.py
    │   ├── dashboard.py
    │   ├── analytics.py
    │   └── ai.py
    ├── routers/
    │   ├── __init__.py
    │   ├── auth.py
    │   ├── dashboard.py
    │   ├── daily_data.py
    │   ├── customer.py
    │   ├── analytics.py
    │   ├── ai.py
    │   ├── settings.py
    │   └── exports.py
    ├── services/
    │   ├── __init__.py
    │   ├── auth_service.py
    │   ├── dashboard_service.py
    │   ├── daily_data_service.py
    │   ├── customer_service.py
    │   ├── analytics_service.py
    │   ├── ai_service.py
    │   ├── report_service.py
    │   ├── settings_service.py
    │   └── export_service.py
    ├── repositories/
    │   ├── __init__.py
    │   ├── base.py                 # BaseRepository (通用CRUD)
    │   ├── user_repo.py
    │   ├── daily_data_repo.py
    │   ├── customer_repo.py
    │   ├── analytics_repo.py       # 复杂聚合SQL
    │   └── settings_repo.py
    ├── ai/
    │   ├── __init__.py
    │   ├── base.py                 # Abstract AIProvider
    │   ├── openai_provider.py
    │   ├── claude_provider.py      # 后续实现
    │   ├── factory.py              # AIProviderFactory (根据配置创建)
    │   ├── rag.py                  # RAG检索逻辑
    │   └── prompts/
    │       ├── __init__.py
    │       ├── base.py
    │       ├── daily_report.py
    │       ├── suggestions.py
    │       ├── intent_parser.py
    │       ├── sql_generator.py
    │       ├── answer_generator.py
    │       └── excel_analyzer.py
    └── utils/
        ├── __init__.py
        ├── encryption.py           # API Key加密/解密
        ├── masking.py              # 数据脱敏工具
        └── excel_utils.py          # Excel读写工具
```

---

# 9. 技术选型说明

## 9.1 为什么选择Next.js而不是纯React？

| 因素 | 选择理由 |
|------|---------|
| **学习价值** | Next.js是当前React生态主流框架，用作求职作品更"现代化" |
| **App Router** | 文件系统路由，layout/page清晰分离，维护成本低 |
| **API Routes** | 可以做BFF层（请求代理、认证中间件），但本项目选择直连FastAPI |
| **Vercel部署** | 一键部署、免费额度够用、自有域名绑定 |
| **SSR可选** | 看板类实时数据用CSR，登录页用SSR |

## 9.2 为什么选择FastAPI而不是Next.js API Routes？

| 因素 | 选择理由 |
|------|---------|
| **数据处理** | Pandas/NumPy是Python生态优势，Node.js无法替代 |
| **类型安全** | Pydantic提供比Zod更强大的数据校验和序列化 |
| **异步支持** | FastAPI原生async，处理长时间AI请求时不阻塞 |
| **依赖注入** | FastAPI的Depends系统比Next.js中间件更灵活 |
| **AI生态** | OpenAI官方Python SDK比JS SDK更成熟 |
| **求职价值** | Python+FastAPI是后端热门技术栈，展示全栈能力 |

## 9.3 为什么选择SQLite而不是PostgreSQL？

| 因素 | 选择理由 |
|------|---------|
| **零配置** | 不需要安装和配置数据库服务 |
| **部署简单** | 一个文件即可，Render免费层不支持持久PostgreSQL |
| **数据量适中** | 单店5-20人使用，数据量不超过100MB |
| **迁移路线** | SQLAlchemy ORM抽象了数据库层，后续迁移到MySQL/PostgreSQL只需改配置 |
| **求职演示** | 面试Demo直接复制.db文件即可运行 |

## 9.4 为什么选择Zustand而不是Redux?

| 因素 | 选择理由 |
|------|---------|
| **简洁** | 一个文件定义Store，不需要Provider/Reducer/Action样板代码 |
| **TypeScript** | 类型推导优秀，不比Redux Toolkit差 |
| **体积** | <2KB vs Redux Toolkit ~30KB |
| **学习曲线** | 5分钟学会，适合个人项目 |
| **persist中间件** | 内置localStorage持久化 |

---

# 10. 关键技术决策记录

## 决策1：单体仓库（Monorepo）vs 独立仓库

**决策**：独立仓库但放在同一个父目录下（`experience-center-copilot/frontend/` + `backend/`）

**原因**：项目只有前后端两个模块，Monorepo工具（Turborepo/Nx）增加不必要的复杂度。用Docker Compose统一管理即可。

## 决策2：前端直连FastAPI vs BFF代理

**决策**：前端直连FastAPI

**原因**：
- 数据看板是CSR的，直接从浏览器调用API更简单
- 少一层网络跳转 = 更低的延迟
- Vercel + Render跨域用CORS解决

**风险**：API地址暴露在前端代码中。缓解：使用环境变量 + CORS白名单。

## 决策3：P0功能纯手工 vs 包含AI

**决策**：MVP（v1.0）包含P0功能但不是AI。AI模块在v1.1再加。

**原因**：
- AI依赖外部API和费用——先跑通核心业务闭环
- 数据录入和看板不依赖AI也能独立使用
- 开发和调试时，mock AI返回即可

## 决策4：多门店预留 vs 单门店硬编码

**决策**：预留多门店设计（store_id字段），MVP只支持单门店。

**原因**：
- 在users/daily_data/customers表设计时加store_id字段几乎零成本
- 避免后续添加时的数据迁移成本
- SQLAlchemy query层添加 `filter(store_id=X)` 即可实现隔离

## 决策5：分页策略

**决策**：客户列表使用偏移分页（Offset-based Pagination），全局统一 `page` + `page_size` 参数。

**原因**：数据量小（最多几千条客户），偏移分页足够。不需要游标分页的复杂性。

---

# 附录

## A. 环境变量清单

### 前端 (.env.local)

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_APP_NAME=Experience Center Sales Ops Copilot
```

### 后端 (.env)

```
# 应用配置
APP_NAME=Experience Center Sales Ops Copilot
APP_VERSION=1.0.0
DEBUG=true
DATABASE_URL=sqlite:///./data/app.db

# 安全
SECRET_KEY=<随机生成的64位字符串>
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS=http://localhost:3000,https://your-app.vercel.app

# AI配置
AI_PROVIDER=openai
AI_MODEL=gpt-4o
OPENAI_API_KEY=sk-...
# ANTHROPIC_API_KEY=sk-ant-... (后续)

# 费率限制
RATE_LIMIT_GLOBAL=100/minute
RATE_LIMIT_AI=5/minute

# 日报
DAILY_REPORT_AUTO_TIME=18:30
```

## B. 系统性能指标

| 指标 | 目标值 | 说明 |
|------|--------|------|
| 首页看板加载 | ≤ 3秒 | 含4个指标卡片+趋势图+排名+漏斗 |
| 数据填报提交 | ≤ 1秒 | 表单提交到返回确认 |
| AI日报生成 | ≤ 15秒 | 含数据查询+AI调用+格式化 |
| API平均响应 | ≤ 200ms | 不包含AI调用 |
| 数据库查询 | ≤ 50ms | 单次SQL查询 |
| 并发用户 | 5-20 | 满足单店使用 |
| 数据库大小 | ≤ 500MB | 一年数据量 |

## C. 开发里程碑

| 周次 | 交付物 | 里程碑 |
|------|--------|--------|
| 第1周 | 项目骨架搭建 | 前后端跑通 + 数据库建表 + JWT认证 |
| 第2周 | P0功能 | 数据填报 + 首页看板 + 用户角色 |
| 第3周 | P1功能（上） | 客户管理 + 销售分析 |
| 第4周 | P1功能（下） + AI | AI日报 + AI问答 + 运营建议 |
| 第5周 | P2功能 | 设置管理 + Excel导出 + 移动端适配 |
| 第6周 | 打磨 + 部署 | 异常处理完善 + 部署上线 + README |

---

> **文档结束。**
>
> **下一步**：等待您的确认后，进入第三步——数据库设计（详细的SQL建表语句 + Seed数据 + 索引设计）。
