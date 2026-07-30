# 日报管理页面 - 完成报告

## 概述
体验中心销售运营 Copilot 第4页：**日报管理（Daily Report）** — 每日销售数据提交、历史列表、经理审核、月度统计。

## 文件清单

### 后端
| 文件 | 说明 |
|------|------|
| `backend/app/schemas/daily_report.py` | 6个 Pydantic schemas（DailyReportCreate, DailyReportUpdate, ReviewAction, DailyReportItem, DailyReportDetail, MonthlyStats） |
| `backend/app/routers/daily_reports.py` | 8个API端点 |
| `backend/app/main.py` | 注册 daily_reports router |

### 前端
| 文件 | 说明 |
|------|------|
| `frontend/src/api/daily-reports.ts` | API客户端（8个函数 + 完整类型定义） |
| `frontend/src/api/mock-daily-reports.ts` | Mock数据（10条报告 + 待审核列表 + 月度统计） |
| `frontend/src/app/(app)/daily-report/page.tsx` | 主页面：双角色Tab（销售/审核）+ 组合4个子组件 |
| `frontend/src/components/features/daily-report/report-form.tsx` | 提交/编辑表单（4项数据输入 + 备注 + 状态展示） |
| `frontend/src/components/features/daily-report/report-table.tsx` | 通用数据表格（8列 + 状态徽标 + 异常标识 + 审核按钮） |
| `frontend/src/components/features/daily-report/review-panel.tsx` | 审核滑出面板（数据展示 + 审核备注 + 通过/驳回） |
| `frontend/src/components/features/daily-report/monthly-stats-bar.tsx` | 月度统计卡片（提交率 + 进店 + 订单 + 转化率） |

## API 端点

| 方法 | 路径 | 说明 | 权限 | 状态 |
|------|------|------|------|------|
| POST | `/api/v1/daily-reports` | 提交日报 | 需登录 | ✅ 200 |
| GET | `/api/v1/daily-reports` | 我的日报列表（分页） | 需登录 | ✅ 200 |
| GET | `/api/v1/daily-reports/today` | 检查今日是否已提交 | 需登录 | ✅ 200 |
| GET | `/api/v1/daily-reports/{id}` | 日报详情 | 本人/管理员/经理 | ✅ 200 |
| PUT | `/api/v1/daily-reports/{id}` | 编辑日报（仅可编辑 submitted/rejected 状态） | 本人 | ✅ 200 |
| GET | `/api/v1/daily-reports/reviews/pending` | 待审核列表 | admin/manager | ✅ 200 |
| POST | `/api/v1/daily-reports/{id}/review` | 审核操作 | admin/manager | ✅ 200 |
| GET | `/api/v1/daily-reports/stats/monthly` | 月度统计 | 需登录 | ✅ 200 |

## 页面功能

### 销售视角
```
┌─ 月度统计卡片 ──────────────────────────────┐
│ [提交率] [累计进店] [累计订单] [平均转化率]    │
├─────────────────────────────────────────────┤
│ 今日日报表单 (4项数据 + 备注 + 提交/重提)      │
├─────────────────────────────────────────────┤
│ 历史日报表格 (8列 + 状态徽标 + 驳回重填标记)   │
└─────────────────────────────────────────────┘
```

### 经理/管理员视角
- 双Tab：我的日报 | 待审核(N)
- 点击待审核行 → 右侧审核面板滑出
- 审核面板：数据展示 + 审核备注 + 通过/驳回按钮
- 驳回后销售可在表单中重新提交

## 技术要点
- `get_current_user` 返回 ORM 对象（`.id`, `.role`），不是 dict
- 月度统计使用 `case()` 表达式计算 approved 天数（SQLite兼容）
- 提交时自动检测异常数据（进店量 > 200 → 标记为异常）
- 自动计算并存储 CVR（自动填充，用户无需输入）
- CheckConstraint 验证数据库层数据范围
- 审核操作双角色隔离：sales 无审核权限

## 构建验证
```
▲ Next.js 16.2.12 (Turbopack)
✓ Compiled successfully
✓ Finished TypeScript
✓ Generating static pages (8/8) in 1331ms
Route: /daily-report  ○  (Static)
```
