# AI助手页面 - 完成报告

## 概述
体验中心销售运营 Copilot 第5页：**AI助手（AI Assistant）** — 对话式销售运营智能助手，支持自然语言查询销售数据、客户分析、排名、建议。

## 文件清单

### 后端
| 文件 | 说明 |
|------|------|
| `backend/app/schemas/ai.py` | 3个 Pydantic schemas（ChatMessage, ChatRequest, ChatResponse） |
| `backend/app/routers/ai.py` | 2个API端点 + 关键词意图路由 + Mock兜底 |
| `backend/app/main.py` | 注册 ai router |

### 前端
| 文件 | 说明 |
|------|------|
| `frontend/src/api/ai.ts` | API客户端（sendChatMessage, fetchQuickPrompts） |
| `frontend/src/api/mock-ai.ts` | Mock数据（6个快捷提示 + 6类关键词回复模板） |
| `frontend/src/app/(app)/ai/page.tsx` | 主页面：聊天容器 + 快捷提问 + 消息列表 + 输入框 |
| `frontend/src/components/features/ai/quick-prompts.tsx` | 快捷提问按钮组（6个场景标签） |
| `frontend/src/components/features/ai/chat-messages.tsx` | 消息气泡列表（用户蓝色右侧 + AI灰色左侧） |
| `frontend/src/components/features/ai/chat-input.tsx` | 输入框（多行自适应 + 回车发送 + 加载状态） |

## API 端点

| 方法 | 路径 | 说明 | 权限 | 状态 |
|------|------|------|------|------|
| POST | `/api/v1/ai/chat` | 发送对话消息 | 需登录 | ✅ 200 |
| GET | `/api/v1/ai/quick-prompts` | 获取快捷提问列表 | 公开 | ✅ 200 |

## 意图识别 & 响应策略

系统采用两层响应机制：**DB实时查询 → Mock兜底**

| 意图关键词 | DB查询内容 | Mock回复 |
|-----------|-----------|---------|
| 今日/今天/日报 | 查询当前用户今日日报数据 | 预设模版数据 |
| 本月/月度/累计/统计 | SUM月度累计（进店/试驾/订单/交付） | 预设月度概览 |
| 逾期/跟进/回访 | 查询 next_followup_at <= today 的客户 | 预设逾期列表 |
| 排名/排行/对比/业绩 | JOIN users + sales 按订单降序 | 预设排名数据 |
| 客户/线索 | COUNT + A/B级客户统计 | 预设客户分析 |
| 建议/怎么/如何/提升/优化 | — | 预设运营建议 |
| 你好/嗨/hello/hi | — | 预设欢迎语 |

## 页面布局
```
┌─ 页面标题 ─────────────────────────────────┐
│  AI 助手                                    │
├─────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────┐│
│  │ [📊 今日数据] [📈 本月统计] [⏰ 逾期] ...  ││
│  ├─────────────────────────────────────────┤│
│  │ 🤖 你好！我是体验中心销售运营AI助手...    ││
│  │                                         ││
│  │                    今天数据怎么样？ 我 ──││
│  │ ── 🤖 今日日报概览：进店18组...         ││
│  │                                         ││
│  │              💬 本月累计数据怎么样？     ││
│  │ ── 🤖 本月累计：进店536组...            ││
│  ├─────────────────────────────────────────┤│
│  │ [输入框__________________________] [发送]││
│  └─────────────────────────────────────────┘│
└─────────────────────────────────────────────┘
```

## 技术要点
- 关键词正则匹配路由意图到对应DB查询函数
- DB查询失败自动降级到Mock回复（确保离线可用）
- `case()` 表达式替代 `.cast(int)` 兼容SQLite
- 消息使用 `useRef` + `scrollIntoView` 自动滚动到底部
- textarea 自适应高度（auto-resize，最大120px）
- 快捷提示动态更新：根据AI回复的建议动态刷新按钮

## 构建验证
```
▲ Next.js 16.2.12 (Turbopack)
✓ Compiled successfully
✓ Finished TypeScript
✓ Generating static pages (9/9) in 1306ms
Route: /ai  ○  (Static)
```
