# Dashboard 页面 · 开发完成报告

## 第 1 页：首页看板 (Dashboard)

---

## 完成文件清单

### 后端 (Backend)

```
backend/
├── requirements.txt              # Python 依赖 (FastAPI + SQLAlchemy + ...)
├── .env.example                  # 环境变量模板
├── data/                         # SQLite 数据库文件目录
└── app/
    ├── main.py                   # FastAPI 入口 + CORS + 路由注册
    ├── init_db.py                # 数据库初始化 + 14天模拟数据种子
    ├── core/
    │   ├── config.py             # Pydantic Settings 配置管理
    │   ├── database.py           # SQLAlchemy 异步引擎 + Session
    │   ├── security.py           # bcrypt 密码哈希 + JWT 签发/验证
    │   ├── exceptions.py         # 统一异常类 (AppException)
    │   └── dependencies.py       # JWT Bearer 认证 + RBAC 权限依赖
    ├── models/
    │   ├── base.py               # SQLAlchemy Declarative Base
    │   ├── user.py               # 用户表 (ORM Model)
    │   ├── daily_data.py         # 销售日报表 (ORM Model)
    │   ├── customer.py           # 客户表 (ORM Model)
    │   └── vehicle.py            # 车型表 (ORM Model)
    ├── schemas/
    │   ├── common.py             # 通用响应 Schema (分页/错误)
    │   ├── user.py               # 登录/用户 Schema
    │   └── dashboard.py          # Dashboard 数据 Schema
    └── routers/
        ├── auth.py               # POST /api/v1/auth/login
        └── dashboard.py          # GET /api/v1/dashboard/summary
```

### 前端 (Frontend)

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Root Layout (zh-CN)
│   │   ├── page.tsx                     # 自动跳转 /dashboard
│   │   ├── globals.css                  # 全局样式 + TailwindCSS
│   │   └── (app)/
│   │       ├── layout.tsx               # App布局 (Sidebar + Header + Content)
│   │       └── dashboard/
│   │           └── page.tsx             # Dashboard 主页面
│   ├── components/
│   │   ├── layout/
│   │   │   ├── sidebar.tsx              # 240px 侧边栏 + 导航
│   │   │   └── header.tsx              # 56px 毛玻璃顶栏
│   │   └── features/dashboard/
│   │       ├── metric-card.tsx          # 指标卡片 (hover上浮)
│   │       ├── trend-chart.tsx          # 7天趋势折线图 (ECharts)
│   │       ├── sales-ranking.tsx        # TOP 5 销售排名表
│   │       ├── overdue-followups.tsx    # 逾期客户列表
│   │       ├── submission-status.tsx    # 填报状态环形图
│   │       ├── sales-comparison.tsx     # 今日业绩柱状对比
│   │       └── funnel-chart.tsx         # 转化漏斗图
│   ├── stores/index.ts                 # Zustand (useAuthStore + useDashboardStore)
│   ├── api/
│   │   ├── client.ts                   # Axios 实例 + JWT 拦截器
│   │   └── endpoints.ts                # API 调用封装
│   ├── types/index.ts                  # TypeScript 类型定义
│   └── lib/utils.ts                    # cn() / formatNumber() 工具函数
└── mock/
    └── dashboard.json                   # Dashboard Mock 数据
```

---

## API 端点

### `GET /api/v1/dashboard/summary?period=today|week|month`

**请求参数**：
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `period` | string | `today` | 统计周期：today/week/month |

**响应数据**：
- `metrics[4]` — 4个KPI指标卡片（进店量/试驾量/订单量/交付量），含环比变化值和趋势方向
- `trend[7]` — 近7天每日汇总数据（日期 + 4项指标）
- `ranking[≤5]` — TOP 5 销售排名（姓名/订单/交付/试驾/转化率）
- `overdue_followups[≤5]` — 逾期未跟进客户（客户名/等级/逾期天数）
- `submission_status` — 今日填报统计（已提交/总数/未提交）

---

## 演示账号

| 工号 | 密码 | 角色 |
|------|------|------|
| `admin` | `admin123` | 管理员 |
| `manager` | `manager123` | 店长 |
| `S001` | `sales123` | 销售顾问 |

---

## 启动命令

```bash
# 后端
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 初始化数据库（首次）
python -m app.init_db

# 前端
cd frontend
npm run dev
```

**前端访问**: http://localhost:3000/dashboard
**后端API**: http://localhost:8000/api/v1/dashboard/summary

---

## 技术覆盖

| 层面 | 技术点 |
|------|--------|
| **后端** | FastAPI + SQLAlchemy 2.x 异步 + Pydantic 2.x + SQLite + bcrypt + JWT + CORS |
| **前端** | Next.js 15 App Router + React 19 + TypeScript 5 + TailwindCSS 4 + ECharts 5 + Zustand 5 + Axios |
| **UI** | 侧边栏240px + 毛玻璃Header + 4指标卡片 + 5种ECharts图表 + 骨架屏加载态 |
| **数据** | 14天模拟数据 + 6用户 + 8车型 + 20客户 + RBAC三层权限 |

---

**状态**: ✅ Dashboard 页面开发完成，等待确认后进入下一页（客户中心）。
