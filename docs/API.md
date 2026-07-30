# Experience Center Sales Ops Copilot

## 新能源汽车体验中心销售运营AI助手 · API接口设计文档

---

**版本**：v1.0
**作者**：陈洪燊
**日期**：2026-07-29
**状态**：初稿 · 待评审
**前置**：PRD v1.0 · 系统架构 v1.0 · 数据库设计 v1.0

---

# 目录

1. [API设计规范](#1-api设计规范)
2. [认证与用户](#2-认证与用户) — 4 端点
3. [Dashboard看板](#3-dashboard看板) — 4 端点
4. [销售数据管理](#4-销售数据管理) — 6 端点
5. [客户管理](#5-客户管理) — 10 端点
6. [订单管理](#6-订单管理) — 7 端点
7. [试驾管理](#7-试驾管理) — 6 端点
8. [销售分析](#8-销售分析) — 7 端点
9. [日报管理](#9-日报管理) — 5 端点
10. [AI助手](#10-ai助手) — 6 端点
11. [Excel导入导出](#11-excel导入导出) — 4 端点
12. [车辆管理](#12-车辆管理) — 5 端点
13. [任务管理](#13-任务管理) — 6 端点
14. [系统设置](#14-系统设置) — 5 端点
15. [系统日志](#15-系统日志) — 2 端点
16. [通用错误码参考](#16-通用错误码参考)

---

# 1. API设计规范

## 1.1 基础约定

| 项目 | 约定 |
|------|------|
| Base URL | `http://localhost:8000/api/v1` |
| 协议 | HTTP/HTTPS |
| 数据格式 | JSON (Content-Type: application/json) |
| 认证方式 | Bearer Token (JWT) |
| 字符编码 | UTF-8 |
| 日期格式 | `YYYY-MM-DD` (date), `YYYY-MM-DDTHH:mm:ss` (datetime) |
| 时区 | Asia/Shanghai (UTC+8) |

## 1.2 统一响应格式

### 成功响应

```json
{
  "code": 200,
  "message": "success",
  "data": { }
}
```

### 列表响应（含分页）

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "page_size": 10,
      "total": 128,
      "total_pages": 13
    }
  }
}
```

### 错误响应

```json
{
  "code": 422,
  "message": "Validation Error",
  "detail": [
    { "field": "test_drives", "message": "试驾次数不能超过接待组数" }
  ]
}
```

## 1.3 HTTP状态码规范

| 状态码 | 含义 | 使用场景 |
|--------|------|---------|
| 200 | OK | GET/PUT 成功 |
| 201 | Created | POST 创建成功 |
| 204 | No Content | DELETE 成功（无返回体） |
| 400 | Bad Request | 请求参数格式错误 |
| 401 | Unauthorized | Token缺失/无效/过期 |
| 403 | Forbidden | 权限不足 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突（重复提交等） |
| 422 | Unprocessable Entity | 业务校验失败 |
| 429 | Too Many Requests | 触发频率限制 |
| 500 | Internal Server Error | 服务器内部错误 |
| 503 | Service Unavailable | AI服务不可用 |

## 1.4 分页、排序、过滤规范

### 通用Query参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `page` | integer | 1 | 页码（从1开始） |
| `page_size` | integer | 10 | 每页条数（min=1, max=100） |
| `sort_by` | string | 各接口不同 | 排序字段名 |
| `sort_order` | string | `desc` | 排序方向：asc / desc |
| `start_date` | date | — | 开始日期（范围查询） |
| `end_date` | date | — | 结束日期（范围查询） |
| `keyword` | string | — | 关键词搜索（模糊匹配） |

### 响应 headers

```
X-Total-Count: 128
X-Page: 1
X-Page-Size: 10
X-Total-Pages: 13
```

## 1.5 权限标记说明

| 标记 | 含义 |
|------|------|
| 🔓 Public | 无需认证 |
| 🔐 Any | 任意已登录用户 |
| 👤 Sales | 销售顾问及以上 |
| 👔 Manager | 店长及以上 |
| ⭐ Admin | 仅管理员（销售运营） |

---

# 2. 认证与用户

## 2.1 登录

### POST /api/v1/auth/login

> 🔓 Public

**Request Body**

```json
{
  "employee_id": "S001",
  "password": "123456"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| employee_id | string | ✅ | 工号 |
| password | string | ✅ | 密码（≥6位） |

**Response 200 — 登录成功**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "token_type": "bearer",
    "expires_in": 86400,
    "user": {
      "id": 1,
      "name": "张三",
      "employee_id": "S001",
      "role": "sales",
      "role_label": "销售顾问",
      "avatar_url": null
    }
  }
}
```

**错误码**

| code | message | 说明 |
|------|---------|------|
| 401 | 账号或密码错误，还剩 4 次尝试机会 | 密码错误 |
| 401 | 账号或密码错误 | 账号不存在（模糊提示） |
| 423 | 账号已被临时锁定，请 15 分钟后重试 | 连续失败≥5次 |
| 400 | 请输入工号 | employee_id为空 |
| 400 | 请输入密码 | password为空 |

---

## 2.2 获取当前用户信息

### GET /api/v1/auth/me

> 🔐 Any

**Headers**
```
Authorization: Bearer {access_token}
```

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "name": "张三",
    "employee_id": "S001",
    "phone": "13800001234",
    "role": "sales",
    "role_label": "销售顾问",
    "avatar_url": null,
    "is_active": true,
    "last_login_at": "2026-07-29T08:30:00",
    "created_at": "2026-01-15T09:00:00"
  }
}
```

---

## 2.3 修改密码

### PUT /api/v1/auth/change-password

> 🔐 Any

**Request Body**

```json
{
  "old_password": "123456",
  "new_password": "654321"
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| old_password | string | ✅ | 原密码 |
| new_password | string | ✅ | ≥6位，不能与旧密码相同 |

**Response 200**

```json
{
  "code": 200,
  "message": "密码修改成功"
}
```

**错误码**

| code | message |
|------|---------|
| 400 | 原密码错误 |
| 400 | 新密码不能与原密码相同 |
| 422 | 新密码长度不能少于6位 |

---

## 2.4 用户列表（管理）

### GET /api/v1/users

> ⭐ Admin

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 10 | 每页条数 |
| keyword | string | — | 按姓名/工号模糊搜索 |
| role | string | — | 按角色筛选：admin / manager / sales |
| is_active | boolean | — | 按状态筛选：true / false |
| sort_by | string | created_at | 排序字段：name / employee_id / role / created_at |
| sort_order | string | desc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 1,
        "name": "张三",
        "employee_id": "S001",
        "phone": "138****1234",
        "role": "sales",
        "role_label": "销售顾问",
        "is_active": true,
        "last_login_at": "2026-07-29T08:30:00",
        "created_at": "2026-01-15T09:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "page_size": 10,
      "total": 12,
      "total_pages": 2
    }
  }
}
```

---

# 3. Dashboard看板

## 3.1 看板核心指标

### GET /api/v1/dashboard/summary

> 🔐 Any

**说明**：返回当前时间筛选维度的核心指标卡片数据。销售顾问只能看到自己的数据；店长和管理员看到全店汇总。

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| period | string | today | 统计周期：today / yesterday / this_week / this_month / custom |
| date | date | 今天 | period=custom时指定日期 |
| start_date | date | — | period=custom时指定开始日期 |
| end_date | date | — | period=custom时指定结束日期 |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "period": "today",
    "date": "2026-07-29",
    "metrics": {
      "store_visits": { "value": 32, "wow": 0.143, "wow_display": "+14.3%", "trend": "up" },
      "test_drives":  { "value": 18, "wow": 0.200, "wow_display": "+20.0%", "trend": "up" },
      "orders":       { "value": 5,  "wow": -0.167, "wow_display": "-16.7%", "trend": "down" },
      "deliveries":   { "value": 3,  "wow": 0,      "wow_display": "持平",    "trend": "flat" },
      "test_drive_cvr": { "value": 0.278, "wow": -0.072, "wow_display": "-7.2pp", "trend": "down" }
    },
    "unreported_count": 0,
    "overdue_followup_count": 3
  }
}
```

**trend取值**：`up` (↑绿色) / `down` (↓红色) / `flat` (→灰色)

---

## 3.2 近N天趋势

### GET /api/v1/dashboard/trend

> 🔐 Any

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| days | integer | 7 | 统计天数（7/14/30） |
| metrics | string | all | 指标选择：store_visits,test_drives,orders,deliveries (逗号分隔) |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "days": 7,
    "series": [
      { "date": "2026-07-23", "store_visits": 28, "test_drives": 15, "orders": 6, "deliveries": 4 },
      { "date": "2026-07-24", "store_visits": 30, "test_drives": 16, "orders": 7, "deliveries": 3 },
      { "date": "2026-07-25", "store_visits": 35, "test_drives": 20, "orders": 8, "deliveries": 5 },
      { "date": "2026-07-26", "store_visits": 22, "test_drives": 12, "orders": 4, "deliveries": 2 },
      { "date": "2026-07-27", "store_visits": 26, "test_drives": 14, "orders": 5, "deliveries": 3 },
      { "date": "2026-07-28", "store_visits": 28, "test_drives": 15, "orders": 6, "deliveries": 4 },
      { "date": "2026-07-29", "store_visits": 32, "test_drives": 18, "orders": 5, "deliveries": 3 }
    ]
  }
}
```

---

## 3.3 销售排名

### GET /api/v1/dashboard/ranking

> 🔐 Any

**说明**：店长/管理员看到完整排名+具体数字；销售顾问只看到自己的排名位置和数字，其他人的数字隐藏（返回 `null`）。

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| period | string | today | today / this_week / this_month |
| sort_by | string | orders | 排序指标：orders / deliveries / test_drive_cvr / store_visits |
| limit | integer | 10 | 返回Top N |

**Response 200** (管理员/店长视角)

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "sort_by": "orders",
    "period": "today",
    "my_rank": null,
    "rankings": [
      { "rank": 1, "user_id": 3, "name": "张三", "store_visits": 8, "test_drives": 5, "orders": 2, "deliveries": 1, "test_drive_cvr": 0.40 },
      { "rank": 2, "user_id": 4, "name": "李四", "store_visits": 6, "test_drives": 3, "orders": 1, "deliveries": 0, "test_drive_cvr": 0.33 },
      { "rank": 3, "user_id": 1, "name": "王五", "store_visits": 7, "test_drives": 4, "orders": 1, "deliveries": 1, "test_drive_cvr": 0.25 }
    ]
  }
}
```

**Response 200** (销售顾问视角)

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "sort_by": "orders",
    "period": "today",
    "my_rank": 3,
    "rankings": [
      { "rank": 1, "name": "***", "store_visits": null, "test_drives": null, "orders": null },
      { "rank": 2, "name": "***", "store_visits": null, "test_drives": null, "orders": null },
      { "rank": 3, "name": "王五", "store_visits": 7, "test_drives": 4, "orders": 1, "deliveries": 1, "test_drive_cvr": 0.25, "is_me": true }
    ]
  }
}
```

---

## 3.4 逾期跟进客户列表

### GET /api/v1/dashboard/overdue-followups

> 🔐 Any

**说明**：返回逾期未跟进的客户列表。销售顾问只看自己客户；店长/管理员看全店。

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| limit | integer | 5 | 返回Top N |
| min_overdue_days | integer | 1 | 最小逾期天数 |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total_overdue": 3,
    "items": [
      {
        "customer_id": 42,
        "name": "王**",
        "phone": "138****5678",
        "level": "A",
        "level_label": "高意向",
        "overdue_days": 3,
        "assigned_to_name": "张三",
        "last_followup_at": "2026-07-26T14:30:00",
        "next_followup_at": "2026-07-27T10:00:00"
      }
    ]
  }
}
```

---

# 4. 销售数据管理

## 4.1 查询今日填报状态

### GET /api/v1/sales/today

> 👤 Sales+

**说明**：获取当前登录用户今日是否已填报、填报状态。

**Response 200 — 未填报**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "date": "2026-07-29",
    "status": "not_submitted",
    "data": null
  }
}
```

**Response 200 — 已填报**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "date": "2026-07-29",
    "status": "submitted",
    "data": {
      "id": 218,
      "store_visits": 8,
      "test_drives": 5,
      "orders_count": 2,
      "deliveries": 1,
      "notes": "上午有1组客户意向很强",
      "can_modify": true,
      "modify_deadline": "2026-07-29T15:02:00",
      "reviewed_by_name": null,
      "review_note": null,
      "created_at": "2026-07-29T14:32:00"
    }
  }
}
```

**status枚举**：`not_submitted` / `submitted` / `reviewed` / `rejected` / `locked`

---

## 4.2 提交今日销售数据

### POST /api/v1/sales

> 👤 Sales+

**Request Body**

```json
{
  "report_date": "2026-07-29",
  "store_visits": 8,
  "test_drives": 5,
  "orders_count": 2,
  "deliveries": 1,
  "notes": "上午有1组客户意向很强"
}
```

| 字段 | 类型 | 必填 | 校验规则 |
|------|------|------|---------|
| report_date | date | ✅ | 不能是未来日期 |
| store_visits | integer | ✅ | ≥0, ≤100 |
| test_drives | integer | ✅ | ≥0, ≤50, ≤store_visits |
| orders_count | integer | ✅ | ≥0, ≤50 |
| deliveries | integer | — | ≥0, ≤50, 默认0 |
| notes | string | — | ≤500字 |

**Response 201 — 提交成功**

```json
{
  "code": 201,
  "message": "数据提交成功",
  "data": {
    "id": 218,
    "report_date": "2026-07-29",
    "status": "submitted",
    "can_modify": true,
    "modify_deadline": "2026-07-29T15:02:00"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 409 | 今日数据已存在，请使用修改功能 |
| 422 | 试驾次数不能超过接待组数 |
| 422 | 接待组数不能超过100组 |
| 400 | 不能填报未来日期的数据 |

---

## 4.3 修改已提交数据

### PUT /api/v1/sales/{id}

> 👤 Sales+ (仅本人 + 管理员)

**说明**：仅 `status=submitted` 或 `status=rejected` 且在修改时限内的记录可修改。

**Request Body** — 同 POST /api/v1/sales

**Response 200**

```json
{
  "code": 200,
  "message": "数据修改成功",
  "data": {
    "id": 218,
    "status": "submitted",
    "updated_at": "2026-07-29T14:45:00"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 403 | 只能修改自己的数据 |
| 400 | 数据已锁定，如需修改请联系管理员 |
| 404 | 记录不存在 |

---

## 4.4 获取销售数据列表（管理端）

### GET /api/v1/sales

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 10 | 每页条数 (max 100) |
| start_date | date | — | 开始日期 |
| end_date | date | — | 结束日期 |
| user_id | integer | — | 按销售顾问筛选 |
| status | string | — | 按状态筛选：submitted / reviewed / rejected / locked |
| is_anomaly | boolean | — | 是否异常数据 |
| sort_by | string | report_date | report_date / store_visits / orders_count / created_at |
| sort_order | string | desc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 218,
        "report_date": "2026-07-29",
        "user_id": 3,
        "user_name": "张三",
        "store_visits": 8,
        "test_drives": 5,
        "orders_count": 2,
        "deliveries": 1,
        "test_drive_cvr": 0.40,
        "status": "submitted",
        "status_label": "已提交",
        "is_anomaly": false,
        "reviewed_by_name": null,
        "created_at": "2026-07-29T14:32:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 218, "total_pages": 22 }
  }
}
```

---

## 4.5 审核/打回销售数据

### PUT /api/v1/sales/{id}/review

> ⭐ Admin

**Request Body**

```json
{
  "action": "approve",
  "note": ""
}
```

```json
{
  "action": "reject",
  "note": "试驾次数与试驾记录不符，请核实后重新提交"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | ✅ | approve(通过) / reject(打回) |
| note | string | — | 审核备注（reject时建议填写原因） |

**Response 200**

```json
{
  "code": 200,
  "message": "审核通过",
  "data": {
    "id": 218,
    "status": "reviewed",
    "reviewed_by": 1,
    "reviewed_at": "2026-07-29T18:15:00"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 400 | 该数据状态不支持审核（当前状态：reviewed） |
| 400 | 打回时必须填写原因 |

---

## 4.6 全员填报状态

### GET /api/v1/sales/submission-status

> 👔 Manager+

**说明**：查看今天哪些销售已填报、哪些未填报。

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| date | date | 今天 | 查询日期 |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "date": "2026-07-29",
    "total_sales": 8,
    "submitted_count": 7,
    "unsubmitted_count": 1,
    "submission_rate": 0.875,
    "items": [
      { "user_id": 3, "name": "张三", "status": "reviewed", "submitted_at": "2026-07-29T14:32:00" },
      { "user_id": 4, "name": "李四", "status": "submitted", "submitted_at": "2026-07-29T15:10:00" },
      { "user_id": 5, "name": "王五", "status": "not_submitted", "submitted_at": null }
    ]
  }
}
```

---

# 5. 客户管理

## 5.1 客户列表

### GET /api/v1/customers

> 🔐 Any

**说明**：销售顾问只看自己的客户；店长/管理员看全店。自动过滤 is_deleted=true。

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 10 | 每页条数 (max 100) |
| keyword | string | — | 按姓名/手机号模糊搜索 |
| status | string | — | 按客户状态筛选（逗号分隔多值） |
| level | string | — | 意向等级：A / B / C / D |
| source | string | — | 来源渠道：walk_in / online_leads / referral / event / other |
| assigned_to | integer | — | 按负责销售筛选（仅manager+可用） |
| vehicle_id | integer | — | 按意向车型筛选 |
| is_overdue | boolean | — | 是否逾期 |
| start_date | date | — | 创建开始日期 |
| end_date | date | — | 创建结束日期 |
| sort_by | string | created_at | 排序字段：name / created_at / last_followup_at / next_followup_at / level |
| sort_order | string | desc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 42,
        "name": "王某某",
        "name_display": "王**",
        "phone": "138****5678",
        "gender": "male",
        "gender_label": "男",
        "vehicle_id": 1,
        "vehicle_name": "ES6 行政版",
        "source": "walk_in",
        "source_label": "自然进店",
        "level": "A",
        "level_label": "高意向",
        "status": "test_driven",
        "status_label": "已试驾",
        "assigned_to": 3,
        "assigned_to_name": "张三",
        "first_contact_at": "2026-07-20T10:00:00",
        "last_followup_at": "2026-07-26T14:30:00",
        "next_followup_at": "2026-07-27T10:00:00",
        "is_overdue": true,
        "overdue_days": 3,
        "created_at": "2026-07-20T10:00:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 128, "total_pages": 13 }
  }
}
```

---

## 5.2 客户详情

### GET /api/v1/customers/{id}

> 🔐 Any

**说明**：销售顾问只能查看自己的客户。

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 42,
    "name": "王某某",
    "name_display": "王**",
    "phone": "13856781234",
    "phone_display": "138****1234",
    "gender": "male",
    "gender_label": "男",
    "vehicle": { "id": 1, "name": "ES6 行政版", "code": "ES6_2025" },
    "budget_min": 35.00,
    "budget_max": 40.00,
    "source": "walk_in",
    "source_label": "自然进店",
    "level": "A",
    "level_label": "高意向",
    "status": "test_driven",
    "status_label": "已试驾",
    "assigned_to": 3,
    "assigned_to_name": "张三",
    "first_contact_at": "2026-07-20T10:00:00",
    "last_followup_at": "2026-07-26T14:30:00",
    "next_followup_at": "2026-07-27T10:00:00",
    "is_overdue": true,
    "overdue_days": 3,
    "lost_reason": null,
    "tags": ["家庭用户", "SUV偏好"],
    "notes": "客户对续航比较关注，需要重点介绍换电服务",
    "recent_followups": [
      {
        "id": 512,
        "contact_type": "phone",
        "contact_type_label": "电话",
        "content": "客户表示还在对比竞品，对价格比较敏感",
        "customer_response": "neutral",
        "next_followup_at": "2026-07-27T10:00:00",
        "created_at": "2026-07-26T14:30:00"
      }
    ],
    "test_drives": [
      {
        "id": 88,
        "appoint_date": "2026-07-25",
        "status": "completed",
        "vehicle_name": "ES6 行政版",
        "feedback": "驾驶体验很好，对智能化功能印象深刻"
      }
    ],
    "orders": [],
    "created_at": "2026-07-20T10:00:00",
    "updated_at": "2026-07-26T14:30:00"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 404 | 客户不存在 |
| 403 | 只能查看自己负责的客户 |

---

## 5.3 新增客户

### POST /api/v1/customers

> 👤 Sales+

**Request Body**

```json
{
  "name": "王某某",
  "phone": "13856781234",
  "gender": "male",
  "vehicle_id": 1,
  "budget_min": 35.00,
  "budget_max": 40.00,
  "source": "walk_in",
  "level": "A",
  "assigned_to": 3,
  "tags": ["家庭用户", "SUV偏好"],
  "notes": "客户对续航比较关注"
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| name | string | ✅ | 2-20个字符 |
| phone | string | ✅ | 11位手机号，1开头，不能重复 |
| gender | string | — | male / female / other |
| vehicle_id | integer | — | 必须是在售车型 |
| budget_min | number | — | ≥0 |
| budget_max | number | — | ≥0, ≥budget_min |
| source | string | ✅ | walk_in / online_leads / referral / event / other |
| level | string | ✅ | A / B / C / D |
| assigned_to | integer | ✅ | 必须是 sales 角色的活跃用户 |
| tags | array[string] | — | 最多10个标签 |
| notes | string | — | ≤500字 |

**Response 201**

```json
{
  "code": 201,
  "message": "客户创建成功",
  "data": {
    "id": 129,
    "name": "王某某",
    "status": "new_lead",
    "assigned_to_name": "张三",
    "created_at": "2026-07-29T16:00:00"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 409 | 该手机号已存在，客户：王某某 (ID:42)，请检查是否重复录入 |
| 422 | 手机号格式不正确 |
| 422 | 姓名长度应为2-20个字符 |
| 400 | 指定的销售顾问不存在或已停用 |

---

## 5.4 更新客户信息

### PUT /api/v1/customers/{id}

> 👤 Sales+ (仅自己的客户 + Admin)

**Request Body** — 同 POST，所有字段可选（仅更新传入的字段）

**Response 200**

```json
{
  "code": 200,
  "message": "客户信息更新成功",
  "data": {
    "id": 129,
    "updated_at": "2026-07-29T16:30:00"
  }
}
```

---

## 5.5 变更客户状态

### PUT /api/v1/customers/{id}/status

> 👤 Sales+ (仅自己的客户 + Admin)

**Request Body**

```json
{
  "status": "test_drive_booked",
  "note": "客户预约了7月30日上午10点试驾ES6"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | ✅ | 目标状态（见状态流转表） |
| note | string | — | 状态变更备注 |

**合法的状态流转**：

| 当前状态 | 可流转到 |
|---------|---------|
| new_lead | contacted, lost |
| contacted | interested, lost |
| interested | test_drive_booked, contacted, lost |
| test_drive_booked | test_driven, lost |
| test_driven | ordered, interested, lost |
| ordered | delivered, lost |
| delivered | (终点,不可变更) |
| lost | new_lead (重新激活) |

**Response 200**

```json
{
  "code": 200,
  "message": "客户状态已变更为「预约试驾」"
}
```

**错误码**

| code | message |
|------|---------|
| 400 | 不允许从「已交付」变更到其他状态 |
| 400 | 不允许从「test_driven」变更到「test_drive_booked」，请按顺序流转 |

---

## 5.6 新增跟进记录

### POST /api/v1/customers/{id}/followups

> 👤 Sales+ (仅自己的客户 + Admin)

**Request Body**

```json
{
  "contact_type": "phone",
  "direction": "outbound",
  "content": "电话沟通了约15分钟，客户对ES6行政版很感兴趣，但觉得价格偏高。已经介绍了目前的金融方案，客户表示需要考虑。",
  "customer_response": "neutral",
  "next_followup_at": "2026-07-31T10:00:00",
  "next_followup_note": "客户说周四给答复，届时再跟进",
  "duration_seconds": 900
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| contact_type | string | ✅ | phone / wechat / in_store / test_drive / sms / other |
| direction | string | ✅ | outbound / inbound |
| content | string | ✅ | ≥10字，≤2000字 |
| customer_response | string | — | positive / neutral / negative / no_answer |
| next_followup_at | datetime | — | 不能早于当前时间 |
| next_followup_note | string | — | ≤255字 |
| duration_seconds | integer | — | ≥0 |

**Response 201**

```json
{
  "code": 201,
  "message": "跟进记录添加成功",
  "data": {
    "id": 520,
    "customer_id": 42,
    "customer_status": "test_driven",
    "next_followup_at": "2026-07-31T10:00:00",
    "created_at": "2026-07-29T16:45:00"
  }
}
```

**副作用**：自动更新 customer.last_followup_at 和 customer.next_followup_at。

---

## 5.7 客户跟进时间线

### GET /api/v1/customers/{id}/followups

> 🔐 Any

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 20 | 每页条数 |
| sort_order | string | desc | 按创建时间：desc(最新在前) |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 520,
        "user_id": 3,
        "user_name": "张三",
        "contact_type": "phone",
        "contact_type_label": "电话",
        "direction": "outbound",
        "direction_label": "外呼",
        "content": "电话沟通了约15分钟...",
        "customer_response": "neutral",
        "customer_response_label": "中性",
        "next_followup_at": "2026-07-31T10:00:00",
        "duration_seconds": 900,
        "created_at": "2026-07-29T16:45:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 20, "total": 8, "total_pages": 1 }
  }
}
```

---

## 5.8 批量分配客户

### POST /api/v1/customers/batch-assign

> ⭐ Admin

**Request Body**

```json
{
  "customer_ids": [42, 45, 48, 51],
  "assigned_to": 4
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| customer_ids | array[integer] | ✅ | 至少1个，最多100个 |
| assigned_to | integer | ✅ | 必须是 sales 角色的活跃用户 |

**Response 200**

```json
{
  "code": 200,
  "message": "批量分配成功",
  "data": {
    "success_count": 4,
    "failed_count": 0,
    "assigned_to": 4,
    "assigned_to_name": "李四"
  }
}
```

---

## 5.9 软删除客户

### DELETE /api/v1/customers/{id}

> ⭐ Admin

**说明**：软删除 —— 设置 is_deleted=true，不物理删除数据。

**Response 200**

```json
{
  "code": 200,
  "message": "客户已删除"
}
```

---

## 5.10 客户统计摘要

### GET /api/v1/customers/stats

> 👔 Manager+

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 128,
    "by_status": {
      "new_lead": 12, "contacted": 20, "interested": 35,
      "test_drive_booked": 8, "test_driven": 25, "ordered": 15,
      "delivered": 10, "lost": 3
    },
    "by_level": { "A": 30, "B": 55, "C": 38, "D": 5 },
    "by_source": { "walk_in": 58, "online_leads": 35, "referral": 20, "event": 10, "other": 5 },
    "overdue_count": 3,
    "avg_followup_interval_hours": 52.5
  }
}
```

---

# 6. 订单管理

## 6.1 订单列表

### GET /api/v1/orders

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 10 | 每页条数 |
| order_status | string | — | pending / deposit_paid / loan_processing / ready_delivery / delivered / cancelled |
| customer_id | integer | — | 按客户筛选 |
| user_id | integer | — | 按销售筛选 |
| vehicle_id | integer | — | 按车型筛选 |
| start_date | date | — | 下单开始日期 |
| end_date | date | — | 下单结束日期 |
| keyword | string | — | 订单号/客户姓名搜索 |
| sort_by | string | order_date | order_date / total_amount / created_at |
| sort_order | string | desc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 56,
        "order_no": "ORD202607290001",
        "customer_id": 42,
        "customer_name": "王某某",
        "vehicle_id": 1,
        "vehicle_name": "ES6 行政版",
        "user_id": 3,
        "user_name": "张三",
        "order_status": "deposit_paid",
        "order_status_label": "定金已付",
        "total_amount": 368000.00,
        "deposit_amount": 5000.00,
        "payment_method": "loan",
        "payment_method_label": "贷款",
        "order_date": "2026-07-29",
        "estimated_delivery": "2026-08-15",
        "actual_delivery": null,
        "created_at": "2026-07-29T11:30:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 56, "total_pages": 6 }
  }
}
```

---

## 6.2 订单详情

### GET /api/v1/orders/{id}

> 👔 Manager+

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 56,
    "order_no": "ORD202607290001",
    "customer": { "id": 42, "name": "王某某", "phone": "138****1234" },
    "vehicle": { "id": 1, "name": "ES6 行政版", "code": "ES6_2025" },
    "user": { "id": 3, "name": "张三" },
    "order_status": "deposit_paid",
    "order_status_label": "定金已付",
    "total_amount": 368000.00,
    "deposit_amount": 5000.00,
    "payment_method": "loan",
    "payment_method_label": "贷款",
    "loan_bank": "建设银行",
    "order_date": "2026-07-29",
    "estimated_delivery": "2026-08-15",
    "actual_delivery": null,
    "delivery_delay_days": null,
    "license_plate": null,
    "insurance_company": "平安保险",
    "notes": null,
    "created_at": "2026-07-29T11:30:00",
    "updated_at": "2026-07-29T14:00:00"
  }
}
```

---

## 6.3 创建订单

### POST /api/v1/orders

> 👤 Sales+

**Request Body**

```json
{
  "customer_id": 42,
  "vehicle_id": 1,
  "total_amount": 368000.00,
  "deposit_amount": 5000.00,
  "payment_method": "loan",
  "loan_bank": "建设银行",
  "insurance_company": "平安保险",
  "estimated_delivery": "2026-08-15",
  "notes": ""
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| customer_id | integer | ✅ | 客户必须存在且未被删除 |
| vehicle_id | integer | ✅ | 车型必须存在且在售 |
| total_amount | number | ✅ | >0 |
| deposit_amount | number | — | ≥0 |
| payment_method | string | — | full / loan / lease |
| loan_bank | string | — | payment_method=loan时必填 |
| insurance_company | string | — | |
| estimated_delivery | date | — | 不能早于今天 |
| notes | string | — | ≤500字 |

**Response 201**

```json
{
  "code": 201,
  "message": "订单创建成功",
  "data": {
    "id": 57,
    "order_no": "ORD202607290002",
    "order_status": "pending",
    "created_at": "2026-07-29T17:00:00"
  }
}
```

**副作用**：如果客户状态不是 `ordered` 或 `delivered`，自动将客户状态更新为 `ordered`。

---

## 6.4 更新订单

### PUT /api/v1/orders/{id}

> 👤 Sales+ (仅自己的订单 + Admin)

**Request Body** — 同 POST，所有字段可选

**限制**：`delivered` 和 `cancelled` 状态的订单不可修改。

---

## 6.5 更新订单状态

### PUT /api/v1/orders/{id}/status

> 👔 Manager+

**Request Body**

```json
{
  "status": "ready_delivery",
  "note": "贷款已审批通过，安排交车"
}
```

```json
{
  "status": "delivered",
  "actual_delivery": "2026-08-15",
  "license_plate": "渝A12345",
  "note": "客户已提车"
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "订单状态已变更为「待交付」"
}
```

---

## 6.6 订单取消

### POST /api/v1/orders/{id}/cancel

> 👔 Manager+

**Request Body**

```json
{
  "reason": "客户资金问题，主动取消"
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "订单已取消",
  "data": { "id": 57, "order_status": "cancelled", "updated_at": "2026-07-29T17:30:00" }
}
```

---

## 6.7 订单统计摘要

### GET /api/v1/orders/stats

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total_orders": 56,
    "total_amount": 20608000.00,
    "by_status": {
      "pending": 3, "deposit_paid": 12, "loan_processing": 8,
      "ready_delivery": 5, "delivered": 25, "cancelled": 3
    },
    "delivery_rate": 0.446,
    "avg_order_amount": 368000.00,
    "top_vehicle": { "id": 1, "name": "ES6 行政版", "count": 18 },
    "top_sales": { "id": 3, "name": "张三", "count": 12 }
  }
}
```

---

# 7. 试驾管理

## 7.1 试驾列表

### GET /api/v1/test-drives

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 10 | 每页条数 |
| status | string | — | appointed / confirmed / in_progress / completed / no_show / cancelled |
| appoint_date | date | — | 按预约日期筛选 |
| customer_id | integer | — | 按客户筛选 |
| user_id | integer | — | 按陪同销售筛选 |
| vehicle_id | integer | — | 按试驾车型筛选 |
| appoint_date_start | date | — | 预约日期范围起始 |
| appoint_date_end | date | — | 预约日期范围结束 |
| sort_by | string | appoint_date | appoint_date / created_at |
| sort_order | string | desc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 88,
        "customer_id": 42,
        "customer_name": "王某某",
        "user_id": 3,
        "user_name": "张三",
        "vehicle_id": 1,
        "vehicle_name": "ES6 行政版",
        "appoint_date": "2026-07-30",
        "appoint_time_slot": "10:00-11:00",
        "actual_start_time": null,
        "actual_end_time": null,
        "duration_minutes": null,
        "status": "confirmed",
        "status_label": "已确认",
        "converted_to_order": false,
        "customer_rating": null,
        "created_at": "2026-07-29T15:00:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 88, "total_pages": 9 }
  }
}
```

---

## 7.2 试驾详情

### GET /api/v1/test-drives/{id}

> 👔 Manager+

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 88,
    "customer": { "id": 42, "name": "王某某", "phone": "138****1234", "level": "A" },
    "user": { "id": 3, "name": "张三" },
    "vehicle": { "id": 1, "name": "ES6 行政版" },
    "appoint_date": "2026-07-30",
    "appoint_time_slot": "10:00-11:00",
    "actual_start_time": null,
    "actual_end_time": null,
    "duration_minutes": null,
    "route": "门店→滨江路→绕城高速→门店",
    "status": "confirmed",
    "feedback": null,
    "customer_rating": null,
    "converted_to_order": false,
    "created_at": "2026-07-29T15:00:00",
    "updated_at": "2026-07-29T15:00:00"
  }
}
```

---

## 7.3 创建试驾预约

### POST /api/v1/test-drives

> 👤 Sales+

**Request Body**

```json
{
  "customer_id": 42,
  "vehicle_id": 1,
  "appoint_date": "2026-07-30",
  "appoint_time_slot": "10:00-11:00",
  "route": "门店→滨江路→绕城高速→门店"
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| customer_id | integer | ✅ | 客户必须存在且未删除 |
| vehicle_id | integer | ✅ | 车型必须在售 |
| appoint_date | date | ✅ | 不能早于今天 |
| appoint_time_slot | string | ✅ | 8个时段之一 |
| route | string | — | ≤255字 |

**Response 201**

```json
{
  "code": 201,
  "message": "试驾预约成功",
  "data": {
    "id": 89,
    "appoint_date": "2026-07-30",
    "appoint_time_slot": "10:00-11:00",
    "status": "appointed",
    "created_at": "2026-07-29T17:10:00"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 409 | 该时间段已存在试驾预约 (ID:88)，请选择其他时间 |
| 400 | 预约日期不能早于今天 |
| 404 | 客户不存在 |

**副作用**：如果客户状态为 `interested`，自动更新为 `test_drive_booked`。

---

## 7.4 检查试驾排期冲突

### GET /api/v1/test-drives/check-conflict

> 👤 Sales+

**Query Parameters**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| vehicle_id | integer | ✅ | 试驾车型 |
| appoint_date | date | ✅ | 预约日期 |
| appoint_time_slot | string | ✅ | 预约时段 |
| exclude_id | integer | — | 排除某个试驾记录（修改场景） |

**Response 200 — 无冲突**

```json
{
  "code": 200,
  "message": "success",
  "data": { "has_conflict": false }
}
```

**Response 200 — 有冲突**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "has_conflict": true,
    "conflict_with": {
      "id": 88,
      "customer_name": "王某某",
      "user_name": "张三"
    }
  }
}
```

---

## 7.5 更新试驾状态

### PUT /api/v1/test-drives/{id}/status

> 👤 Sales+

**Request Body — 开始试驾**

```json
{
  "status": "in_progress",
  "actual_start_time": "2026-07-30T10:05:00"
}
```

**Request Body — 完成试驾**

```json
{
  "status": "completed",
  "actual_end_time": "2026-07-30T10:35:00",
  "feedback": "客户对加速性能和智能座舱非常满意，表示会认真考虑",
  "customer_rating": 5
}
```

**Request Body — 未到店**

```json
{
  "status": "no_show"
}
```

**Request Body — 取消**

```json
{
  "status": "cancelled",
  "cancelled_reason": "客户临时有事，改约下周"
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "试驾状态已更新为「已完成」"
}
```

---

## 7.6 试驾统计摘要

### GET /api/v1/test-drives/stats

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 88,
    "by_status": { "appointed": 5, "confirmed": 10, "completed": 65, "no_show": 5, "cancelled": 3 },
    "conversion_rate": 0.35,
    "no_show_rate": 0.057,
    "avg_rating": 4.6,
    "avg_duration_minutes": 28,
    "busiest_slot": "14:00-15:00",
    "daily_trend": [
      { "date": "2026-07-23", "total": 3, "completed": 2 },
      { "date": "2026-07-24", "total": 4, "completed": 4 }
    ]
  }
}
```

---

# 8. 销售分析

## 8.1 转化漏斗

### GET /api/v1/analytics/funnel

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |
| user_id | integer | — | 按销售顾问筛选（默认全店） |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "period": { "start": "2026-07-01", "end": "2026-07-29" },
    "stages": [
      { "stage": "store_visits",   "label": "进店",   "count": 856, "rate": null },
      { "stage": "test_drives",    "label": "试驾",   "count": 458, "rate": 0.535 },
      { "stage": "orders",         "label": "订单",   "count": 128, "rate": 0.279 },
      { "stage": "deliveries",     "label": "交付",   "count": 85,  "rate": 0.664 }
    ],
    "overall_conversion": 0.099
  }
}
```

---

## 8.2 渠道来源分析

### GET /api/v1/analytics/channel

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "channels": [
      {
        "source": "walk_in", "label": "自然进店",
        "total_customers": 58, "percentage": 45.3,
        "test_driven": 35, "ordered": 18,
        "test_drive_rate": 0.603, "order_rate": 0.310
      },
      {
        "source": "online_leads", "label": "线上线索",
        "total_customers": 35, "percentage": 27.3,
        "test_driven": 18, "ordered": 7,
        "test_drive_rate": 0.514, "order_rate": 0.200
      },
      {
        "source": "referral", "label": "老客推荐",
        "total_customers": 20, "percentage": 15.6,
        "test_driven": 14, "ordered": 8,
        "test_drive_rate": 0.700, "order_rate": 0.400
      },
      {
        "source": "event", "label": "活动引流",
        "total_customers": 10, "percentage": 7.8,
        "test_driven": 6, "ordered": 2,
        "test_drive_rate": 0.600, "order_rate": 0.200
      },
      {
        "source": "other", "label": "其他",
        "total_customers": 5, "percentage": 3.9,
        "test_driven": 2, "ordered": 1,
        "test_drive_rate": 0.400, "order_rate": 0.200
      }
    ]
  }
}
```

---

## 8.3 销售顾问业绩对比

### GET /api/v1/analytics/comparison

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "period": { "start": "2026-07-01", "end": "2026-07-29" },
    "sales": [
      {
        "user_id": 3, "name": "张三",
        "store_visits": 185, "test_drives": 98, "orders": 28, "deliveries": 18,
        "test_drive_cvr": 0.286, "visit_to_drive_cvr": 0.530
      },
      {
        "user_id": 4, "name": "李四",
        "store_visits": 160, "test_drives": 82, "orders": 22, "deliveries": 15,
        "test_drive_cvr": 0.268, "visit_to_drive_cvr": 0.512
      }
    ],
    "averages": {
      "store_visits": 152, "test_drives": 80, "orders": 20, "deliveries": 13,
      "test_drive_cvr": 0.250, "visit_to_drive_cvr": 0.526
    }
  }
}
```

---

## 8.4 周度趋势

### GET /api/v1/analytics/trend-weekly

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| weeks | integer | 8 | 统计最近几周 |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "weeks": [
      {
        "week_start": "2026-06-01", "week_end": "2026-06-07",
        "store_visits": 198, "test_drives": 102, "orders": 28,
        "deliveries": 18, "test_drive_cvr": 0.275
      },
      {
        "week_start": "2026-06-08", "week_end": "2026-06-14",
        "store_visits": 210, "test_drives": 110, "orders": 32,
        "deliveries": 20, "test_drive_cvr": 0.291
      }
    ]
  }
}
```

---

## 8.5 KPI达成进度

### GET /api/v1/analytics/kpi-progress

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| period | string | this_month | this_month / this_quarter / this_year |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "period": "2026-07",
    "days_elapsed": 29,
    "days_total": 31,
    "progress_pct": 0.935,
    "targets": [
      { "metric": "orders",        "label": "订单",   "target": 150, "actual": 128, "pct": 0.853, "on_track": true },
      { "metric": "deliveries",    "label": "交付",   "target": 100, "actual": 85,  "pct": 0.850, "on_track": true },
      { "metric": "test_drive_cvr","label": "试驾转化率","target": 0.30,"actual": 0.279,"pct": 0.93, "on_track": false }
    ]
  }
}
```

---

## 8.6 试驾转化率趋势

### GET /api/v1/analytics/test-drive-cvr-trend

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| weeks | integer | 12 | 最近几周 |
| user_id | integer | — | 按销售顾问筛选 |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "series": [
      { "week_start": "2026-05-01", "test_drive_cvr": 0.310, "test_drives": 85, "orders": 26 },
      { "week_start": "2026-05-08", "test_drive_cvr": 0.295, "test_drives": 90, "orders": 27 }
    ],
    "avg_cvr": 0.288,
    "trend": "slightly_down"
  }
}
```

---

## 8.7 导出分析报表

### GET /api/v1/analytics/export

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| format | string | excel | excel / pdf |
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |
| sections | string | all | 导出哪些分析模块（逗号分隔：funnel,channel,comparison,trend） |

**Response 200** — 文件下载 (Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet)

---

# 9. 日报管理

## 9.1 日报列表

### GET /api/v1/daily-reports

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | |
| page_size | integer | 10 | |
| start_date | date | — | |
| end_date | date | — | |
| send_status | string | — | draft / sent / archived |
| sort_order | string | desc | 按report_date |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 29,
        "report_date": "2026-07-29",
        "title": "重庆XXX体验中心销售日报 | 2026-07-29",
        "generated_by": 1,
        "generated_by_name": "王五",
        "is_auto_generated": false,
        "is_edited": false,
        "send_status": "draft",
        "send_status_label": "草稿",
        "created_at": "2026-07-29T18:30:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 29, "total_pages": 3 }
  }
}
```

---

## 9.2 日报详情

### GET /api/v1/daily-reports/{id}

> 👔 Manager+

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 29,
    "report_date": "2026-07-29",
    "title": "重庆XXX体验中心销售日报 | 2026-07-29",
    "content": "# 📊 重庆XXX体验中心\n# 销售日报 | 2026-07-29\n\n## 一、今日核心数据\n...",
    "summary_data": {
      "store_visits": 32, "store_visits_wow": 0.14,
      "test_drives": 18, "test_drives_wow": 0.20,
      "orders": 5, "orders_wow": -0.17,
      "deliveries": 3, "deliveries_wow": 0,
      "test_drive_cvr": 0.278,
      "top_sales": [
        {"name": "张三", "orders": 2, "deliveries": 1}
      ],
      "overdue_followups": 3,
      "unreported_users": 0,
      "anomalies": ["试驾转化率低于上周均值35%"]
    },
    "is_auto_generated": false,
    "is_edited": true,
    "edited_by": 1,
    "edited_by_name": "王五",
    "edited_at": "2026-07-29T18:45:00",
    "send_status": "sent",
    "sent_at": "2026-07-29T19:00:00",
    "generated_by": 1,
    "generated_by_name": "王五",
    "created_at": "2026-07-29T18:30:00"
  }
}
```

---

## 9.3 通过日报日期获取日报（常用快捷接口）

### GET /api/v1/daily-reports/by-date

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| date | date | ✅ | 日报日期 |

**Response 200** — 同 9.2 详情

**Response 200 — 日报不存在**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

## 9.4 保存/更新日报

### PUT /api/v1/daily-reports/{id}

> 👔 Manager+

**Request Body**

```json
{
  "content": "# 修改后的日报内容...",
  "title": "修改后的标题"
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "日报已更新",
  "data": {
    "id": 29,
    "is_edited": true,
    "edited_at": "2026-07-29T18:50:00"
  }
}
```

---

## 9.5 更新日报发送状态

### PUT /api/v1/daily-reports/{id}/send-status

> 👔 Manager+

**Request Body**

```json
{
  "send_status": "sent"
}
```

---

# 10. AI助手

## 10.1 生成日报

### POST /api/v1/ai/generate-report

> 👔 Manager+

**Request Body**

```json
{
  "date": "2026-07-29",
  "style": "detailed"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| date | date | — | 默认今天 |
| style | string | — | detailed(详细) / concise(简洁)，默认detailed |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "report_id": 29,
    "title": "重庆XXX体验中心销售日报 | 2026-07-29",
    "content": "# 📊 重庆XXX体验中心\n# 销售日报 | 2026-07-29\n\n...",
    "summary_data": { },
    "tokens_used": 1250,
    "generated_at": "2026-07-29T18:30:05"
  }
}
```

**错误码**

| code | message |
|------|---------|
| 503 | AI服务暂时不可用，请稍后重试 |
| 504 | AI生成超时，请重试或缩小日期范围 |
| 400 | 该日期的日报已存在，请使用重新生成功能 |

---

## 10.2 生成运营建议

### POST /api/v1/ai/suggestions

> 👔 Manager+

**Request Body**

```json
{
  "days": 30,
  "focus_areas": ["conversion", "channel", "personnel"]
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| days | integer | — | 分析天数（7/14/30），默认30 |
| focus_areas | array[string] | — | 关注领域：conversion(转化) / channel(渠道) / personnel(人员) / timing(时间) |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "analysis_period": { "start": "2026-06-30", "end": "2026-07-29", "days": 30 },
    "suggestions": [
      {
        "id": "sug-001",
        "priority": "high",
        "priority_label": "高",
        "category": "conversion",
        "category_label": "转化率",
        "title": "周末试驾转化率持续下降，建议调整周末试驾安排",
        "finding": "近4个周末的试驾→订单转化率为22%，低于工作日均值31%",
        "data_basis": {
          "weekday_cvr": 0.31, "weekend_cvr": 0.22, "trend": "declining"
        },
        "recommendation": "建议（1）周末增加1名资深销售值班，确保高峰期接待质量；（2）将热门试驾时段（14:00-16:00）的预约间隔从1小时缩短至45分钟",
        "expected_impact": "预计可提升周末转化率3-5个百分点"
      },
      {
        "id": "sug-002",
        "priority": "medium",
        "priority_label": "中",
        "category": "personnel",
        "category_label": "人员",
        "title": "新销售赵六的试驾转化率显著低于团队均值，建议安排辅导",
        "finding": "赵六近30天试驾转化率为15%，团队均值为28%，差距明显",
        "data_basis": { "user_cvr": 0.15, "team_avg_cvr": 0.28 },
        "recommendation": "建议安排资深销售张三进行一次试驾陪同，观察赵六的试驾讲解流程并给出改进建议",
        "expected_impact": "预计2周内可提升至20%以上"
      }
    ],
    "generated_at": "2026-07-29T18:35:00",
    "tokens_used": 2800
  }
}
```

**priority**：`high`(🔴) / `medium`(🟡) / `low`(🟢)

---

## 10.3 AI智能问答

### POST /api/v1/ai/chat

> 👔 Manager+

**说明**：支持多轮对话，使用 `session_id` 关联上下文。

**Request Body**

```json
{
  "question": "上周试驾转化率是多少？和张三比怎么样？",
  "session_id": "sess_abc123"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| question | string | ✅ | 自然语言问题 |
| session_id | string | — | 会话ID（首次不传，后续使用返回的session_id保持上下文） |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "session_id": "sess_abc123",
    "answer": "上周（7.22-7.26）全店试驾转化率为31%（85次试驾→26单）。张三的个人转化率为35%（28次试驾→10单），高于全店均值4个百分点，排名第2。",
    "data_sources": [
      { "type": "metric", "label": "上周试驾转化率", "query": "SELECT ..." },
      { "type": "ranking", "label": "张三排名", "query": "SELECT ..." }
    ],
    "tokens_used": 850
  }
}
```

**错误码**

| code | message |
|------|---------|
| 429 | 操作过于频繁，请 1 分钟后再试 |
| 400 | 请输入问题 |

---

## 10.4 AI数据解读（上传Excel）

### POST /api/v1/ai/analyze-excel

> 👔 Manager+

**Request**: `multipart/form-data`

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | file | ✅ | Excel文件 (.xlsx/.xls，≤10MB) |
| analysis_type | string | — | summary(概览) / deep(深度分析)，默认summary |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "file_name": "销售数据_7月.xlsx",
    "data_overview": { "rows": 250, "columns": 8, "date_range": { "start": "2026-07-01", "end": "2026-07-29" } },
    "key_findings": [
      "7月订单量呈上升趋势，从月初日均3.2单升至月末日均5.8单",
      "7月15日（周六）进店量异常高（58组），可能与当日车展活动有关",
      "试驾转化率波动较大（22%-38%），建议关注工作日与周末的差异"
    ],
    "anomalies": [
      { "date": "2026-07-15", "metric": "store_visits", "value": 58, "expected": 32, "deviation": "+81%" }
    ],
    "tokens_used": 1500
  }
}
```

**错误码**

| code | message |
|------|---------|
| 400 | 仅支持 .xlsx 和 .xls 格式 |
| 400 | 文件大小不能超过10MB |
| 422 | 无法解析该Excel文件，请检查文件格式 |

---

## 10.5 日报重新生成

### POST /api/v1/ai/regenerate-report

> 👔 Manager+

**说明**：对已存在的日报重新生成（覆盖原内容）。

**Request Body**

```json
{
  "date": "2026-07-29",
  "style": "detailed"
}
```

**Response 200** — 同 10.1

**错误码**

| code | message |
|------|---------|
| 404 | 该日期暂无日报，请先生成 |

---

## 10.6 AI使用统计

### GET /api/v1/ai/usage-stats

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | 本月1日 | |
| end_date | date | 今天 | |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "period": { "start": "2026-07-01", "end": "2026-07-29" },
    "total_calls": 145,
    "total_tokens": 185000,
    "total_cost_usd": 1.85,
    "by_type": {
      "report": { "calls": 29, "tokens": 36250 },
      "suggestion": { "calls": 15, "tokens": 42000 },
      "chat": { "calls": 95, "tokens": 80750 },
      "excel_analysis": { "calls": 6, "tokens": 26000 }
    },
    "error_rate": 0.021
  }
}
```

---

# 11. Excel导入导出

## 11.1 导出销售数据

### GET /api/v1/exports/sales

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| start_date | date | — | |
| end_date | date | — | |
| user_id | integer | — | |

**Response 200** — 文件下载 (Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet)

---

## 11.2 导出客户列表

### GET /api/v1/exports/customers

> 👔 Manager+

**Query Parameters** — 同 GET /api/v1/customers（除 pagination 参数外）

**Response 200** — 文件下载

---

## 11.3 导入Excel数据

### POST /api/v1/exports/import

> ⭐ Admin

**Request**: `multipart/form-data`

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| file | file | ✅ | .xlsx/.xls，≤10MB |
| data_type | string | ✅ | sales(销售数据) / customers(客户数据) |
| mode | string | — | append(追加) / replace(替换)，默认append |

**Response 200**

```json
{
  "code": 200,
  "message": "导入完成（部分成功）",
  "data": {
    "excel_record_id": 35,
    "data_type": "sales",
    "total_rows": 150,
    "success_rows": 145,
    "error_rows": 5,
    "status": "partial",
    "errors": [
      { "row": 23, "field": "test_drives", "message": "试驾次数(12)不能超过接待组数(8)" },
      { "row": 67, "field": "employee_id", "message": "工号 S099 不存在" },
      { "row": 89, "field": "report_date", "message": "日期格式错误" }
    ],
    "duration_ms": 3200
  }
}
```

**错误码**

| code | message |
|------|---------|
| 400 | 文件格式不支持，仅支持 .xlsx 和 .xls |
| 400 | 文件大小不能超过10MB |
| 400 | 模板版本不匹配，请下载最新模板 |

---

## 11.4 导入导出历史

### GET /api/v1/exports/history

> 👔 Manager+

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | |
| page_size | integer | 10 | |
| operation | string | — | import / export |
| data_type | string | — | sales / customers / orders / all |
| status | string | — | pending / processing / completed / partial / failed |
| sort_order | string | desc | 按created_at |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 35,
        "user_id": 1,
        "user_name": "王五",
        "operation": "import",
        "operation_label": "导入",
        "data_type": "sales",
        "data_type_label": "销售数据",
        "file_name": "7月销售数据.xlsx",
        "total_rows": 150,
        "success_rows": 145,
        "error_rows": 5,
        "status": "partial",
        "status_label": "部分成功",
        "duration_ms": 3200,
        "created_at": "2026-07-29T16:00:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 35, "total_pages": 4 }
  }
}
```

---

# 12. 车辆管理

## 12.1 车辆列表

### GET /api/v1/vehicles

> 🔐 Any (列表无限制，但编辑仅Admin)

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| is_active | boolean | — | 筛选在售/停售（不传返回全部） |
| category | string | — | SUV / Sedan / MPV / Coupe / Wagon |
| keyword | string | — | 名称/编码模糊搜索 |
| sort_by | string | sort_order | sort_order / name / price_min / created_at |
| sort_order | string | asc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 1,
        "name": "ES6 行政版",
        "code": "ES6_2025",
        "brand": "NEXPower",
        "category": "SUV",
        "category_label": "SUV",
        "energy_type": "BEV",
        "energy_type_label": "纯电动",
        "price_min": 33.80,
        "price_max": 42.60,
        "price_display": "33.80-42.60万",
        "range_km": 625,
        "acceleration": 4.5,
        "seats": 5,
        "image_url": null,
        "is_active": true,
        "sort_order": 1,
        "created_at": "2026-01-15T09:00:00"
      }
    ]
  }
}
```

---

## 12.2 车辆详情

### GET /api/v1/vehicles/{id}

> 🔐 Any

**Response 200** — 同列表项结构

---

## 12.3 新增车型

### POST /api/v1/vehicles

> ⭐ Admin

**Request Body**

```json
{
  "name": "ES6 行政版",
  "code": "ES6_2025",
  "brand": "NEXPower",
  "category": "SUV",
  "energy_type": "BEV",
  "price_min": 33.80,
  "price_max": 42.60,
  "range_km": 625,
  "acceleration": 4.5,
  "seats": 5,
  "image_url": null,
  "is_active": true,
  "sort_order": 1
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| name | string | ✅ | 1-100字符 |
| code | string | ✅ | 1-30字符，唯一 |
| brand | string | ✅ | 1-50字符 |
| category | string | ✅ | SUV / Sedan / MPV / Coupe / Wagon |
| energy_type | string | ✅ | BEV / PHEV / EREV / FCV |
| price_min | number | ✅ | ≥0 |
| price_max | number | ✅ | ≥0, ≥price_min |
| range_km | integer | — | |
| acceleration | number | — | |
| seats | integer | — | 2-9 |
| image_url | string | — | |
| is_active | boolean | — | 默认true |
| sort_order | integer | — | 默认0 |

**Response 201**

```json
{
  "code": 201,
  "message": "车型创建成功",
  "data": { "id": 9, "name": "ES6 行政版" }
}
```

**错误码**

| code | message |
|------|---------|
| 409 | 车型编码已存在 |
| 422 | 价格范围设置不合理（最低价不能高于最高价） |

---

## 12.4 更新车型

### PUT /api/v1/vehicles/{id}

> ⭐ Admin

**Request Body** — 同 POST，所有字段可选

---

## 12.5 启停车型

### PUT /api/v1/vehicles/{id}/toggle-active

> ⭐ Admin

**Request Body**

```json
{
  "is_active": false
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "车型已停售",
  "data": { "id": 9, "is_active": false }
}
```

**说明**：停售车型不会出现在客户录入页的下拉选项，但历史数据保留。

---

# 13. 任务管理

## 13.1 任务列表

### GET /api/v1/tasks

> 🔐 Any

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | 页码 |
| page_size | integer | 10 | 每页条数 |
| status | string | — | pending / in_progress / completed / dismissed |
| task_type | string | — | 任务类型筛选 |
| priority | string | — | high / medium / low |
| assigned_to | integer | — | 按负责人筛选（manager+可用） |
| due_date_start | date | — | 截止日期起始 |
| due_date_end | date | — | 截止日期截止 |
| sort_by | string | created_at | due_date / priority / created_at / status |
| sort_order | string | desc | asc / desc |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 156,
        "title": "客户「王某某」跟进已逾期3天",
        "task_type": "followup_overdue",
        "task_type_label": "跟进逾期提醒",
        "priority": "high",
        "priority_label": "高",
        "status": "pending",
        "status_label": "待处理",
        "assigned_to": 3,
        "assigned_to_name": "张三",
        "related_type": "customer",
        "related_id": 42,
        "due_date": "2026-07-30T18:00:00",
        "created_at": "2026-07-29T08:00:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 10, "total": 156, "total_pages": 16 }
  }
}
```

---

## 13.2 待办数量

### GET /api/v1/tasks/pending-count

> 🔐 Any

**说明**：返回当前用户的待处理任务数（用于导航栏Badge）。

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 5,
    "by_priority": { "high": 2, "medium": 2, "low": 1 },
    "by_type": {
      "followup_overdue": 2,
      "followup_due_today": 2,
      "data_entry_reminder": 1
    }
  }
}
```

---

## 13.3 任务详情

### GET /api/v1/tasks/{id}

> 🔐 Any

**Response 200** — 同列表项 + description 字段

---

## 13.4 创建任务

### POST /api/v1/tasks

> 🔐 Any

**Request Body**

```json
{
  "title": "跟进客户王某某",
  "description": "客户上周试驾后表示需要考虑，本周四跟进",
  "task_type": "custom",
  "priority": "high",
  "assigned_to": 3,
  "related_type": "customer",
  "related_id": 42,
  "due_date": "2026-07-31T18:00:00"
}
```

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| title | string | ✅ | 1-200字符 |
| description | string | — | |
| task_type | string | ✅ | 见枚举值字典 |
| priority | string | ✅ | high / medium / low |
| assigned_to | integer | — | 必须是活跃用户 |
| related_type | string | — | customer / sales / test_drive / orders / follow_up |
| related_id | integer | — | |
| due_date | datetime | — | 不能早于当前时间 |

**Response 201**

```json
{
  "code": 201,
  "message": "任务创建成功",
  "data": { "id": 157, "status": "pending" }
}
```

---

## 13.5 更新任务状态

### PUT /api/v1/tasks/{id}/status

> 🔐 Any (自己的任务 + Admin)

**Request Body**

```json
{
  "status": "completed"
}
```

| status | 说明 |
|--------|------|
| in_progress | 开始处理 |
| completed | 标记完成（自动记录completed_at + completed_by） |
| dismissed | 忽略 |

**Response 200**

```json
{
  "code": 200,
  "message": "任务状态已更新",
  "data": { "id": 157, "status": "completed", "completed_at": "2026-07-29T17:00:00" }
}
```

---

## 13.6 批量标记完成

### POST /api/v1/tasks/batch-complete

> 🔐 Any

**Request Body**

```json
{
  "task_ids": [156, 158, 159]
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "已标记 3 个任务为完成"
}
```

---

# 14. 系统设置

## 14.1 获取配置

### GET /api/v1/settings

> ⭐ Admin

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "submission_deadline": "18:00",
    "modification_lock_minutes": 30,
    "overdue_threshold_hours": 48,
    "anomaly_detection_std": 3,
    "daily_report_auto_time": "18:30",
    "data_retention_days": 365,
    "ai_provider": "openai",
    "ai_model": "gpt-4o",
    "ai_api_key_configured": true,
    "system_timezone": "Asia/Shanghai"
  }
}
```

---

## 14.2 更新配置

### PUT /api/v1/settings

> ⭐ Admin

**Request Body** — 按需传入要更新的字段

```json
{
  "submission_deadline": "18:30",
  "modification_lock_minutes": 60,
  "ai_model": "gpt-4o-mini"
}
```

**Response 200**

```json
{
  "code": 200,
  "message": "配置已更新"
}
```

---

## 14.3 系统信息

### GET /api/v1/settings/about

> ⭐ Admin

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "app_name": "Experience Center Sales Ops Copilot",
    "version": "1.0.0",
    "database_size_mb": 4.2,
    "total_users": 12,
    "total_customers": 586,
    "uptime_hours": 720
  }
}
```

---

## 14.4 数据备份

### GET /api/v1/settings/backup

> ⭐ Admin

**Response 200** — 文件下载（完整SQLite数据库文件备份）

---

## 14.5 用户管理

### CRUD端点

| 方法 | 路径 | 说明 | 对应 2.4 |
|------|------|------|---------|
| GET | /api/v1/users | 用户列表 | 详见 2.4 |
| POST | /api/v1/users | 创建用户 | 需Admin |
| PUT | /api/v1/users/{id} | 更新用户信息 | 需Admin |
| DELETE | /api/v1/users/{id} | 停用用户（is_active=false） | 需Admin |
| PUT | /api/v1/users/{id}/reset-password | 重置密码为默认密码 | 需Admin |

### POST /api/v1/users — 创建用户

> ⭐ Admin

**Request Body**

```json
{
  "name": "赵六",
  "employee_id": "S006",
  "phone": "13900006666",
  "role": "sales",
  "password": "123456"
}
```

**Response 201**

```json
{
  "code": 201,
  "message": "用户创建成功，默认密码为 123456，请提醒用户首次登录后修改密码",
  "data": { "id": 6, "name": "赵六", "employee_id": "S006" }
}
```

**错误码**

| code | message |
|------|---------|
| 409 | 工号已存在 |
| 409 | 手机号已被使用 |

---

# 15. 系统日志

## 15.1 操作日志列表

### GET /api/v1/system-logs

> ⭐ Admin

**Query Parameters**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | integer | 1 | |
| page_size | integer | 20 | |
| user_id | integer | — | |
| action | string | — | login / create / update / delete / export / import / review / config_change / ai_call |
| target | string | — | users / sales / customer / orders / settings / system |
| target_id | integer | — | |
| status | string | — | success / failure |
| start_date | datetime | — | |
| end_date | datetime | — | |
| sort_order | string | desc | 按created_at |

**Response 200**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 15230,
        "user_id": 3,
        "user_name": "张三",
        "action": "login",
        "target": "system",
        "target_id": null,
        "detail": "{\"method\":\"password\"}",
        "ip_address": "192.168.1.100",
        "user_agent": "Mozilla/5.0 ...",
        "status": "success",
        "created_at": "2026-07-29T08:30:00"
      }
    ],
    "pagination": { "page": 1, "page_size": 20, "total": 15230, "total_pages": 762 }
  }
}
```

---

## 15.2 清除旧日志

### DELETE /api/v1/system-logs

> ⭐ Admin

**Query Parameters**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| before_date | date | ✅ | 清除此日期之前的日志 |

**Response 200**

```json
{
  "code": 200,
  "message": "已清除 8500 条日志记录（2026-01-01之前）"
}
```

---

# 16. 通用错误码参考

## 16.1 业务错误码

| code | 常量 | 说明 |
|------|------|------|
| 400 | BAD_REQUEST | 请求参数格式错误 |
| 401 | UNAUTHORIZED | 未认证或Token过期 |
| 403 | FORBIDDEN | 无权限访问 |
| 404 | NOT_FOUND | 资源不存在 |
| 409 | CONFLICT | 资源冲突（重复/状态不一致） |
| 422 | VALIDATION_ERROR | 业务校验失败 |
| 429 | RATE_LIMITED | 触发频率限制 |

## 16.2 校验错误响应格式

```json
{
  "code": 422,
  "message": "数据校验失败",
  "detail": [
    { "field": "store_visits", "message": "接待组数最小为0" },
    { "field": "test_drives", "message": "试驾次数不能超过接待组数（8组）" },
    { "field": "phone", "message": "手机号格式不正确" }
  ]
}
```

## 16.3 特定场景错误码

| code | message | 场景 |
|------|---------|------|
| 400 | 数据已锁定，如需修改请联系管理员 | 超时修改 sales |
| 400 | 该数据状态不支持审核（当前状态：reviewed） | 重复审核 |
| 400 | 不允许从「已交付」变更到其他状态 | 非法状态流转 |
| 400 | 打回时必须填写原因 | reject 无原因 |
| 400 | 当日数据已存在，请使用修改功能 | 重复提交 sales |
| 400 | 该时间段已存在试驾预约 | 试驾排期冲突 |
| 400 | 新密码不能与原密码相同 | 修改密码 |
| 409 | 工号已存在 | 创建用户 |
| 409 | 手机号已被使用 | 创建用户/客户 |
| 423 | 账号已被临时锁定 | 登录锁定 |
| 503 | AI服务暂时不可用 | AI API 不可用 |
| 504 | AI生成超时，请重试 | AI API 超时 |

---

# 附录 A：API端点完整索引

| 序号 | 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|------|
| 1 | POST | `/api/v1/auth/login` | 🔓 | 登录 |
| 2 | GET | `/api/v1/auth/me` | 🔐 | 当前用户信息 |
| 3 | PUT | `/api/v1/auth/change-password` | 🔐 | 修改密码 |
| 4 | GET | `/api/v1/users` | ⭐ | 用户列表 |
| 5 | POST | `/api/v1/users` | ⭐ | 创建用户 |
| 6 | PUT | `/api/v1/users/{id}` | ⭐ | 更新用户 |
| 7 | DELETE | `/api/v1/users/{id}` | ⭐ | 停用用户 |
| 8 | PUT | `/api/v1/users/{id}/reset-password` | ⭐ | 重置密码 |
| 9 | GET | `/api/v1/dashboard/summary` | 🔐 | 看板核心指标 |
| 10 | GET | `/api/v1/dashboard/trend` | 🔐 | 近N天趋势 |
| 11 | GET | `/api/v1/dashboard/ranking` | 🔐 | 销售排名 |
| 12 | GET | `/api/v1/dashboard/overdue-followups` | 🔐 | 逾期客户列表 |
| 13 | GET | `/api/v1/sales/today` | 👤 | 今日填报状态 |
| 14 | POST | `/api/v1/sales` | 👤 | 提交销售数据 |
| 15 | PUT | `/api/v1/sales/{id}` | 👤 | 修改销售数据 |
| 16 | GET | `/api/v1/sales` | 👔 | 销售数据列表 |
| 17 | PUT | `/api/v1/sales/{id}/review` | ⭐ | 审核销售数据 |
| 18 | GET | `/api/v1/sales/submission-status` | 👔 | 全员填报状态 |
| 19 | GET | `/api/v1/customers` | 🔐 | 客户列表 |
| 20 | GET | `/api/v1/customers/stats` | 👔 | 客户统计摘要 |
| 21 | GET | `/api/v1/customers/{id}` | 🔐 | 客户详情 |
| 22 | POST | `/api/v1/customers` | 👤 | 新增客户 |
| 23 | PUT | `/api/v1/customers/{id}` | 👤 | 更新客户 |
| 24 | PUT | `/api/v1/customers/{id}/status` | 👤 | 变更客户状态 |
| 25 | POST | `/api/v1/customers/{id}/followups` | 👤 | 新增跟进记录 |
| 26 | GET | `/api/v1/customers/{id}/followups` | 🔐 | 客户跟进时间线 |
| 27 | POST | `/api/v1/customers/batch-assign` | ⭐ | 批量分配客户 |
| 28 | DELETE | `/api/v1/customers/{id}` | ⭐ | 软删除客户 |
| 29 | GET | `/api/v1/orders` | 👔 | 订单列表 |
| 30 | GET | `/api/v1/orders/stats` | 👔 | 订单统计摘要 |
| 31 | GET | `/api/v1/orders/{id}` | 👔 | 订单详情 |
| 32 | POST | `/api/v1/orders` | 👤 | 创建订单 |
| 33 | PUT | `/api/v1/orders/{id}` | 👤 | 更新订单 |
| 34 | PUT | `/api/v1/orders/{id}/status` | 👔 | 更新订单状态 |
| 35 | POST | `/api/v1/orders/{id}/cancel` | 👔 | 取消订单 |
| 36 | GET | `/api/v1/test-drives` | 👔 | 试驾列表 |
| 37 | GET | `/api/v1/test-drives/stats` | 👔 | 试驾统计摘要 |
| 38 | GET | `/api/v1/test-drives/check-conflict` | 👤 | 检查排期冲突 |
| 39 | GET | `/api/v1/test-drives/{id}` | 👔 | 试驾详情 |
| 40 | POST | `/api/v1/test-drives` | 👤 | 创建试驾预约 |
| 41 | PUT | `/api/v1/test-drives/{id}/status` | 👤 | 更新试驾状态 |
| 42 | GET | `/api/v1/analytics/funnel` | 👔 | 转化漏斗 |
| 43 | GET | `/api/v1/analytics/channel` | 👔 | 渠道分析 |
| 44 | GET | `/api/v1/analytics/comparison` | 👔 | 业绩对比 |
| 45 | GET | `/api/v1/analytics/trend-weekly` | 👔 | 周度趋势 |
| 46 | GET | `/api/v1/analytics/kpi-progress` | 👔 | KPI达成进度 |
| 47 | GET | `/api/v1/analytics/test-drive-cvr-trend` | 👔 | 试驾转化率趋势 |
| 48 | GET | `/api/v1/analytics/export` | 👔 | 导出分析报表 |
| 49 | GET | `/api/v1/daily-reports` | 👔 | 日报列表 |
| 50 | GET | `/api/v1/daily-reports/by-date` | 👔 | 按日期获取日报 |
| 51 | GET | `/api/v1/daily-reports/{id}` | 👔 | 日报详情 |
| 52 | PUT | `/api/v1/daily-reports/{id}` | 👔 | 保存/更新日报 |
| 53 | PUT | `/api/v1/daily-reports/{id}/send-status` | 👔 | 更新发送状态 |
| 54 | POST | `/api/v1/ai/generate-report` | 👔 | AI生成日报 |
| 55 | POST | `/api/v1/ai/regenerate-report` | 👔 | AI重新生成日报 |
| 56 | POST | `/api/v1/ai/suggestions` | 👔 | AI运营建议 |
| 57 | POST | `/api/v1/ai/chat` | 👔 | AI智能问答 |
| 58 | POST | `/api/v1/ai/analyze-excel` | 👔 | AI数据解读 |
| 59 | GET | `/api/v1/ai/usage-stats` | 👔 | AI使用统计 |
| 60 | GET | `/api/v1/exports/sales` | 👔 | 导出销售数据 |
| 61 | GET | `/api/v1/exports/customers` | 👔 | 导出客户列表 |
| 62 | POST | `/api/v1/exports/import` | ⭐ | 导入Excel |
| 63 | GET | `/api/v1/exports/history` | 👔 | 导入导出历史 |
| 64 | GET | `/api/v1/vehicles` | 🔐 | 车辆列表 |
| 65 | GET | `/api/v1/vehicles/{id}` | 🔐 | 车辆详情 |
| 66 | POST | `/api/v1/vehicles` | ⭐ | 新增车型 |
| 67 | PUT | `/api/v1/vehicles/{id}` | ⭐ | 更新车型 |
| 68 | PUT | `/api/v1/vehicles/{id}/toggle-active` | ⭐ | 启停车型 |
| 69 | GET | `/api/v1/tasks` | 🔐 | 任务列表 |
| 70 | GET | `/api/v1/tasks/pending-count` | 🔐 | 待办数量 |
| 71 | GET | `/api/v1/tasks/{id}` | 🔐 | 任务详情 |
| 72 | POST | `/api/v1/tasks` | 🔐 | 创建任务 |
| 73 | PUT | `/api/v1/tasks/{id}/status` | 🔐 | 更新任务状态 |
| 74 | POST | `/api/v1/tasks/batch-complete` | 🔐 | 批量标记完成 |
| 75 | GET | `/api/v1/settings` | ⭐ | 获取配置 |
| 76 | PUT | `/api/v1/settings` | ⭐ | 更新配置 |
| 77 | GET | `/api/v1/settings/about` | ⭐ | 系统信息 |
| 78 | GET | `/api/v1/settings/backup` | ⭐ | 数据备份 |
| 79 | GET | `/api/v1/system-logs` | ⭐ | 操作日志列表 |
| 80 | DELETE | `/api/v1/system-logs` | ⭐ | 清除旧日志 |

**总计：80个API端点，覆盖15个功能模块，4个权限级别。**

---

> **文档结束。**
>
> **80个端点、15个模块、完整请求/响应示例、错误码、权限矩阵、分页/排序/过滤规范。**
>
> **下一步**：等待您的确认后，进入第五步——UI设计（页面布局 + 组件交互 + 响应式方案）。