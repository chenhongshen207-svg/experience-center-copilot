# 销售分析页面 - 完成报告

## 概述
体验中心销售运营 Copilot 第3页：**销售分析（Sales Analysis）** — 转化漏斗、渠道来源、业绩对比、趋势洞察。

## 文件清单

### 后端
| 文件 | 说明 |
|------|------|
| `backend/app/schemas/analytics.py` | 8个 Pydantic schemas（FunnelStage, FunnelData, ChannelItem, ChannelData, SalesComparisonItem, ComparisonData, WeeklyTrendPoint, WeeklyTrendData, KpiTarget, KpiProgressData, CvrTrendPoint, CvrTrendData） |
| `backend/app/routers/analytics.py` | 6个API端点 |
| `backend/app/main.py` | 注册 analytics router |

### 前端
| 文件 | 说明 |
|------|------|
| `frontend/src/api/analytics.ts` | API客户端（fetchFunnel, fetchChannel, fetchComparison, fetchWeeklyTrend, fetchKpiProgress, fetchCvrTrend） |
| `frontend/src/api/mock-analytics.ts` | Mock数据（所有6个数据模块） |
| `frontend/src/app/(app)/analytics/page.tsx` | 主页面：周期选择器 + 6个图表区域 + 骨架屏加载态 |
| `frontend/src/components/features/analytics/funnel-chart.tsx` | ECharts 横向漏斗图（4阶段 + 转化率标签） |
| `frontend/src/components/features/analytics/channel-donut.tsx` | ECharts 环形图 + 数据明细表 |
| `frontend/src/components/features/analytics/comparison-chart.tsx` | ECharts 分组柱状图（销售顾问 × 4指标） |
| `frontend/src/components/features/analytics/weekly-trend-chart.tsx` | ECharts 混合图（柱状图 × 4 + 折线图 × 1 双Y轴） |
| `frontend/src/components/features/analytics/kpi-progress-cards.tsx` | KPI进度条卡片（3个指标 + on_track状态徽标） |
| `frontend/src/components/features/analytics/cvr-trend-chart.tsx` | ECharts 面积折线图 + 30%目标参考线 |

## API 端点

| 方法 | 路径 | 说明 | 状态 |
|------|------|------|------|
| GET | `/api/v1/analytics/funnel` | 转化漏斗（进店→试驾→订单→交付） | ✅ 200 |
| GET | `/api/v1/analytics/channel` | 渠道来源分析（5渠道 + 试驾率/订单率） | ✅ 200 |
| GET | `/api/v1/analytics/comparison` | 销售顾问业绩对比（人均指标） | ✅ 200 |
| GET | `/api/v1/analytics/trend-weekly?weeks=8` | 周度趋势（柱状+折线混合） | ✅ 200 |
| GET | `/api/v1/analytics/kpi-progress?period=this_month` | KPI达成进度（on_track判断） | ✅ 200 |
| GET | `/api/v1/analytics/test-drive-cvr-trend?weeks=12` | 试驾转化率趋势（trend方向检测） | ✅ 200 |

## 页面布局
```
┌─ 周期选择器 ──────────────────────────────┐
│   [本月] [上月] [上周]                      │
├──────────────────────┬──────────────────────┤
│   转化漏斗            │   渠道来源分析        │
│   (横向柱状图)        │   (环形图+明细表)     │
├──────────────────────┴──────────────────────┤
│   销售顾问业绩对比 (分组柱状图)               │
├─────────────────────────────────────────────┤
│   周度趋势 (柱状+折线双Y轴)                   │
├──────────────────────┬──────────────────────┤
│   KPI达成进度         │   试驾转化率趋势      │
│   (进度条卡片)        │   (面积折线+目标线)   │
└──────────────────────┴──────────────────────┘
```

## 技术要点
- ECharts 按需导入（tree-shaking），每个图表组件只注册所需的 chart/component/renderer
- channel 端点使用 SQLAlchemy `case()` 表达式替代 `in_().cast(int)` 以兼容 SQLite
- API → Mock 兜底策略：`try { fetch } catch { use MOCK_ANALYTICS }`
- CVR 趋势方向的检测算法：前后半段均值差 > 0.02 判定升/降，否则稳定
- KPI on_track 判断：实际达成率 vs 时间进度比例

## 构建验证
```
▲ Next.js 16.2.12 (Turbopack)
✓ Compiled successfully in 5.1s
✓ Finished TypeScript in 4.8s
✓ Generating static pages (7/7) in 1305ms
Route: /analytics  ○  (Static)
```
