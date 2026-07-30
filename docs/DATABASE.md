# Experience Center Sales Ops Copilot

## 新能源汽车体验中心销售运营AI助手 · 数据库设计文档

---

**版本**：v1.0
**作者**：陈洪燊
**日期**：2026-07-29
**状态**：初稿 · 待评审
**前置**：PRD v1.0 · 系统架构 v1.0

---

# 目录

1. [设计总览](#1-设计总览)
2. [ER图](#2-er图)
3. [表结构详细设计](#3-表结构详细设计)
   - [3.1 users — 用户表](#31-users--用户表)
   - [3.2 sales — 销售日报表](#32-sales--销售日报表)
   - [3.3 customer — 客户表](#33-customer--客户表)
   - [3.4 vehicle — 车型表](#34-vehicle--车型表)
   - [3.5 orders — 订单表](#35-orders--订单表)
   - [3.6 test_drive — 试驾表](#36-test_drive--试驾表)
   - [3.7 daily_report — 日报表](#37-daily_report--日报表)
   - [3.8 follow_up — 客户跟进表](#38-follow_up--客户跟进表)
   - [3.9 tasks — 任务表](#39-tasks--任务表)
   - [3.10 ai_logs — AI调用日志表](#310-ai_logs--ai调用日志表)
   - [3.11 system_logs — 系统日志表](#311-system_logs--系统日志表)
   - [3.12 upload_records — 上传记录表](#312-upload_records--上传记录表)
   - [3.13 excel_records — Excel操作记录表](#313-excel_records--excel操作记录表)
4. [索引设计汇总](#4-索引设计汇总)
5. [外键关系汇总](#5-外键关系汇总)
6. [枚举值字典](#6-枚举值字典)
7. [初始化种子数据](#7-初始化种子数据)
8. [SQLite建表语句（完整DDL）](#8-sqlite建表语句完整ddl)

---

# 1. 设计总览

## 1.1 设计原则

| 原则 | 说明 |
|------|------|
| **每表必有主键** | 所有表使用 INTEGER 自增主键 |
| **每表必有时间戳** | created_at + updated_at，无例外 |
| **软删除优先** | 客户、用户、车型使用 is_deleted 标记，不物理删除 |
| **外键约束** | 所有关联字段显式声明 FOREIGN KEY |
| **枚举用CHECK** | SQLite不支持ENUM类型，使用 VARCHAR + CHECK 约束 |
| **默认值明确** | 所有字段除明确可为NULL外，均设DEFAULT值 |
| **索引跟随查询** | 索引只为实际查询场景设计，不过度索引 |
| **命名规范** | 表名 snake_case 小写，字段名 snake_case 小写，FK命名 `{referenced_table}_id` |

## 1.2 表清单

| 序号 | 表名 | 实体含义 | 记录数量级 | 所属模块 |
|------|------|---------|-----------|---------|
| 1 | `users` | 系统用户（管理员/店长/销售顾问） | ~20 | 认证与权限 |
| 2 | `sales` | 销售顾问每日业绩数据 | ~5,000/年 | 数据填报 |
| 3 | `customer` | 客户/线索信息 | ~5,000/年 | 客户管理 |
| 4 | `vehicle` | 在售车型信息 | ~20 | 车型管理 |
| 5 | `orders` | 客户订单 | ~1,000/年 | 订单管理 |
| 6 | `test_drive` | 试驾预约与记录 | ~2,000/年 | 试驾管理 |
| 7 | `daily_report` | AI生成日报 | ~365/年 | 日报管理 |
| 8 | `follow_up` | 客户跟进记录 | ~20,000/年 | 客户管理 |
| 9 | `tasks` | 系统任务与提醒 | ~500 | 任务管理 |
| 10 | `ai_logs` | AI接口调用日志 | ~2,000/年 | AI管理 |
| 11 | `system_logs` | 系统操作日志 | ~50,000/年 | 系统管理 |
| 12 | `upload_records` | 文件上传记录 | ~500/年 | 文件管理 |
| 13 | `excel_records` | Excel导入导出记录 | ~200/年 | 数据管理 |

## 1.3 数据库物理特性

| 属性 | 值 |
|------|-----|
| 数据库类型 | SQLite 3.45+ (MVP) → PostgreSQL 16+ (v2.0) |
| 字符集 | UTF-8 (SQLite默认) |
| 文件路径 | `backend/data/app.db` |
| WAL模式 | 启用（Write-Ahead Logging，提升并发读取） |
| 外键约束 | 启用 `PRAGMA foreign_keys = ON` |
| 预估体积 | ~50MB/年（5人使用） |

---

# 2. ER图

## 2.1 完整实体关系图

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                          │
│                                   核心业务域                                              │
│                                                                                          │
│  ┌──────────┐       ┌──────────────┐       ┌──────────────┐       ┌──────────────┐      │
│  │  users   │       │    sales     │       │  customer    │       │   orders     │      │
│  ├──────────┤       ├──────────────┤       ├──────────────┤       ├──────────────┤      │
│  │ id (PK)  │──┐    │ id (PK)      │       │ id (PK)      │──┐    │ id (PK)      │      │
│  │ name     │  │    │ user_id (FK) │──┐    │ name         │  │    │ customer_id  │──┐   │
│  │ employee │  │    │ report_date  │  │    │ phone        │  │    │ (FK→customer)│  │   │
│  │ _id (UQ) │  │    │ store_visits │  │    │ vehicle_id   │──┤    │ vehicle_id   │──┤   │
│  │ phone    │  │    │ test_drives  │  │    │ (FK→vehicle) │  │    │ (FK→vehicle) │  │   │
│  │ password │  │    │ orders_count │  │    │ assigned_to  │──┤    │ user_id (FK) │──┤   │
│  │ role     │  │    │ deliveries   │  │    │ (FK→users)   │  │    │ order_status │  │   │
│  │ store_id │  │    │ notes        │  │    │ source       │  │    │ total_amount │  │   │
│  │ is_active│  │    │ status       │  │    │ level        │  │    │ order_date   │  │   │
│  │ created  │  │    │ reviewed_by  │──┘    │ status       │  │    │ delivery_date│  │   │
│  │ _at      │  │    │ created_at   │       │ first_contact│  │    │ notes        │  │   │
│  │ updated  │  │    │ updated_at   │       │ last_follow  │  │    │ is_deleted   │  │   │
│  │ _at      │  │    └──────────────┘       │ up_at        │  │    │ created_at   │  │   │
│  └──────────┘  │                           │ next_follow  │  │    │ updated_at   │  │   │
│                │                           │ up_at        │  │    └──────────────┘  │   │
│                │                           │ is_deleted   │  │                       │   │
│                │                           │ created_at   │  │    ┌──────────────┐  │   │
│                │                           │ updated_at   │  │    │ test_drive   │  │   │
│                │                           └──────┬───────┘  │    ├──────────────┤  │   │
│                │                                  │          │    │ id (PK)      │  │   │
│                │                                  │          │    │ customer_id  │──┘   │
│                │    ┌──────────────┐              │          │    │ (FK→customer)│      │
│                │    │  follow_up   │              │          │    │ user_id (FK) │──┐   │
│                │    ├──────────────┤              │          │    │ vehicle_id   │──┤   │
│                │    │ id (PK)      │              │          │    │ (FK→vehicle) │  │   │
│                │    │ customer_id  │──────────────┘          │    │ appoint_time │  │   │
│                │    │ (FK→customer)│                         │    │ actual_time  │  │   │
│                │    │ user_id (FK) │─────────────────────────┤    │ status       │  │   │
│                │    │ contact_type │                         │    │ feedback     │  │   │
│                │    │ content      │                         │    │ created_at   │  │   │
│                │    │ next_follow  │                         │    │ updated_at   │  │   │
│                │    │ up_at        │                         │    └──────────────┘  │   │
│                │    │ created_at   │                         │                       │   │
│                │    └──────────────┘                         │    ┌──────────────┐  │   │
│                │                                             │    │   vehicle    │  │   │
│                │                                             │    ├──────────────┤  │   │
│                │                                             │    │ id (PK)      │◄─┘   │
│                │                                             │    │ name         │      │
│                │                                             │    │ code (UQ)    │      │
│                │                                             │    │ category     │      │
│                │                                             │    │ price_min    │      │
│                │                                             │    │ price_max    │      │
│                │                                             │    │ is_active    │      │
│                │                                             │    │ created_at   │      │
│                │                                             │    │ updated_at   │      │
│                │                                             │    └──────────────┘      │
│                │                                                                        │
│                                   辅助域                                                  │
│                                                                                          │
│  ┌──────────────┐       ┌──────────────┐       ┌──────────────┐       ┌──────────────┐  │
│  │daily_report  │       │    tasks     │       │   ai_logs    │       │ system_logs  │  │
│  ├──────────────┤       ├──────────────┤       ├──────────────┤       ├──────────────┤  │
│  │ id (PK)      │       │ id (PK)      │       │ id (PK)      │       │ id (PK)      │  │
│  │ report_date  │       │ title        │       │ user_id (FK) │──┐    │ user_id (FK) │──┤
│  │ generated_by │──┐    │ description  │       │ type         │  │    │ action       │  │
│  │ (FK→users)   │  │    │ task_type    │       │ model        │  │    │ target       │  │
│  │ content      │  │    │ assigned_to  │──┐    │ prompt_hash  │  │    │ target_id    │  │
│  │ summary_data │  │    │ (FK→users)   │  │    │ response     │  │    │ detail       │  │
│  │ is_edited    │  │    │ due_date     │  │    │ tokens_in    │  │    │ ip_address   │  │
│  │ created_at   │  │    │ priority     │  │    │ tokens_out   │  │    │ user_agent   │  │
│  │ updated_at   │  │    │ status       │  │    │ latency_ms   │  │    │ created_at   │  │
│  └──────────────┘  │    │ related_id   │  │    │ is_error     │  │    └──────────────┘  │
│                    │    │ related_type │  │    │ error_msg    │  │                       │
│                    │    │ completed_at │  │    │ created_at   │  │                       │
│                    │    │ created_at   │  │    └──────────────┘  │                       │
│                    │    │ updated_at   │  │                       │                       │
│                    │    └──────────────┘  │    ┌──────────────┐  │                       │
│                    │                      │    │upload_records│  │                       │
│                    │                      │    ├──────────────┤  │                       │
│                    │                      │    │ id (PK)      │  │                       │
│                    │                      │    │ user_id (FK) │──┘                       │
│                    │                      │    │ file_name    │                          │
│                    │                      │    │ file_type    │                          │
│                    │                      │    │ file_size    │                          │
│                    │                      │    │ file_path    │                          │
│                    │                      │    │ upload_type  │                          │
│                    │                      │    │ status       │                          │
│                    │                      │    │ error_msg    │                          │
│                    │                      │    │ created_at   │                          │
│                    │                      │    └──────────────┘                          │
│                    │                      │                                               │
│                    │                      │    ┌──────────────┐                          │
│                    │                      │    │ excel_records │                          │
│                    │                      │    ├──────────────┤                          │
│                    │                      │    │ id (PK)      │                          │
│                    │                      │    │ user_id (FK) │──┘
│                    │                      │    │ operation    │
│                    │                      │    │ file_name    │
│                    │                      │    │ rows_count   │
│                    │                      │    │ direction    │
│                    │                      │    │ status       │
│                    │                      │    │ error_msg    │
│                    │                      │    │ created_at   │
│                    │                      │    └──────────────┘
│                    │                      │
│                    └──────────────────────┘
│                          all FK→users
│
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

## 2.2 核心业务域关系说明

```
users (1) ──────────< sales (N)           一个用户有多条销售日报
users (1) ──────────< customer (N)         一个销售负责多个客户
users (1) ──────────< follow_up (N)        一个销售有多条跟进记录
users (1) ──────────< orders (N)           一个销售经手多个订单
users (1) ──────────< test_drive (N)       一个销售安排多次试驾
users (1) ──────────< tasks (N)            一个用户被分配多个任务
users (1) ──────────< daily_report (N)     一个运营生成多份日报
users (1) ──────────< ai_logs (N)          一个用户有多条AI调用
users (1) ──────────< system_logs (N)      一个用户有多条操作日志
users (1) ──────────< upload_records (N)   一个用户有多条上传记录
users (1) ──────────< excel_records (N)    一个用户有多条Excel操作

vehicle (1) ─────────< customer (N)        一个车型被多个客户意向选择
vehicle (1) ─────────< orders (N)          一个车型被多个订单购买
vehicle (1) ─────────< test_drive (N)      一个车型被多次试驾

customer (1) ────────< follow_up (N)       一个客户有多条跟进记录
customer (1) ────────< orders (N)          一个客户可能多次下单
customer (1) ────────< test_drive (N)      一个客户可能多次试驾
```

---

# 3. 表结构详细设计

## 3.1 users — 用户表

### 存在意义

系统所有登录用户的账号信息和身份凭证。统一管理管理员（销售运营）、店长、销售顾问三种角色。用户表是权限控制的核心——每一个API请求都通过JWT解析出user_id，再据此判断数据访问范围。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 用户唯一ID |
| 2 | `name` | VARCHAR(50) | NOT NULL | — | 用户真实姓名 |
| 3 | `employee_id` | VARCHAR(20) | NOT NULL / **UQ** | — | 工号，登录账号 |
| 4 | `phone` | VARCHAR(15) | **UQ** | NULL | 手机号（找回密码用） |
| 5 | `password_hash` | VARCHAR(255) | NOT NULL | — | bcrypt 加密密码 |
| 6 | `role` | VARCHAR(20) | NOT NULL / **CHECK** | 'sales' | 角色：admin(管理员/销售运营) / manager(店长) / sales(销售顾问) |
| 7 | `avatar_url` | VARCHAR(255) | — | NULL | 头像URL |
| 8 | `is_active` | BOOLEAN | NOT NULL | TRUE | 账号启用状态（FALSE=停用，不可登录） |
| 9 | `last_login_at` | DATETIME | — | NULL | 最后登录时间 |
| 10 | `last_login_ip` | VARCHAR(45) | — | NULL | 最后登录IP |
| 11 | `password_changed_at` | DATETIME | — | NULL | 密码最后修改时间（用于判断是否需要强制修改） |
| 12 | `login_attempts` | INTEGER | NOT NULL | 0 | 连续登录失败次数（≥5次锁定15分钟） |
| 13 | `locked_until` | DATETIME | — | NULL | 账号锁定到期时间 |
| 14 | `created_at` | DATETIME | NOT NULL / **INDEX** | CURRENT_TIMESTAMP | 创建时间 |
| 15 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_users` | id | PRIMARY KEY | 主键 |
| `uq_users_employee_id` | employee_id | UNIQUE | 工号唯一，登录查询 |
| `uq_users_phone` | phone | UNIQUE | 手机号唯一 |
| `idx_users_role` | role | B-tree | 按角色筛选用户列表 |
| `idx_users_is_active` | is_active | B-tree | 筛选启用/停用用户 |
| `idx_users_created_at` | created_at | B-tree | 按创建时间排序 |

### CHECK约束

```sql
role IN ('admin', 'manager', 'sales')
is_active IN (0, 1)
login_attempts >= 0
```

### 状态说明

| 状态字段 | 值 | 含义 | 业务影响 |
|---------|-----|------|---------|
| `is_active` | TRUE | 正常 | 可登录、可使用系统 |
| `is_active` | FALSE | 停用 | 无法登录，已有数据保留 |
| `locked_until` | NULL | 未锁定 | 正常登录 |
| `locked_until` | > NOW | 已锁定 | 限制登录，需等待到期 |

---

## 3.2 sales — 销售日报表

### 存在意义

记录每位销售顾问每天的核心业绩数据（接待组数、试驾次数、订单数、交付数）。这是系统的**数据入口核心表**——首页看板的指标卡片、趋势图、销售排名、AI日报、运营建议全部基于这张表的数据聚合。

替代原来销售运营每天手工汇总的Excel。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 记录唯一ID |
| 2 | `user_id` | INTEGER | **FK → users.id** / NOT NULL | — | 填报的销售顾问 |
| 3 | `report_date` | DATE | NOT NULL | — | 业绩归属日期 |
| 4 | `store_visits` | INTEGER | NOT NULL / CHECK(>=0, <=100) | 0 | 当日客户接待组数 |
| 5 | `test_drives` | INTEGER | NOT NULL / CHECK(>=0, <=50) | 0 | 当日试驾次数 |
| 6 | `orders_count` | INTEGER | NOT NULL / CHECK(>=0, <=50) | 0 | 当日订单数 |
| 7 | `deliveries` | INTEGER | NOT NULL / CHECK(>=0, <=50) | 0 | 当日交付数 |
| 8 | `test_drive_cvr` | DECIMAL(5,4) | — | NULL | 试驾→订单转化率（冗余字段，方便查询排序） |
| 9 | `visit_to_drive_cvr` | DECIMAL(5,4) | — | NULL | 进店→试驾转化率（冗余字段） |
| 10 | `notes` | TEXT | — | NULL | 备注（≤500字，如"上午车展活动"） |
| 11 | `status` | VARCHAR(20) | NOT NULL / **CHECK** / **INDEX** | 'submitted' | 状态：submitted(已提交) / reviewed(已审核) / rejected(已打回) / locked(已锁定) |
| 12 | `reviewed_by` | INTEGER | FK → users.id | NULL | 审核人（销售运营） |
| 13 | `reviewed_at` | DATETIME | — | NULL | 审核时间 |
| 14 | `review_note` | VARCHAR(500) | — | NULL | 审核备注/打回原因 |
| 15 | `is_anomaly` | BOOLEAN | NOT NULL | FALSE | 是否被系统标记为异常数据（偏离历史均值>3σ） |
| 16 | `anomaly_reason` | VARCHAR(255) | — | NULL | 异常原因描述 |
| 17 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 提交时间 |
| 18 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 最后更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_sales` | id | PRIMARY KEY | 主键 |
| `uq_sales_user_date` | (user_id, report_date) | UNIQUE | 同一人同一天仅一条记录 |
| `idx_sales_report_date` | report_date | B-tree | 按日期查询汇总、趋势 |
| `idx_sales_user_id` | user_id | B-tree | 按销售查询个人数据 |
| `idx_sales_status` | status | B-tree | 按状态筛选（审核流程） |
| `idx_sales_date_user` | (report_date, user_id) | B-tree | 日报表聚合查询 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_sales_user` | user_id | users.id | CASCADE | CASCADE |
| `fk_sales_reviewer` | reviewed_by | users.id | SET NULL | CASCADE |

### CHECK约束

```sql
store_visits >= 0 AND store_visits <= 100
test_drives >= 0 AND test_drives <= 50
orders_count >= 0 AND orders_count <= 50
deliveries >= 0 AND deliveries <= 50
status IN ('submitted', 'reviewed', 'rejected', 'locked')
```

### 状态流转

```
              ┌──────────┐
              │  未填报   │ (表中不存在记录)
              └────┬─────┘
                   │ 销售顾问提交
                   ↓
              ┌──────────┐
         ┌────│submitted │
         │    └────┬─────┘
         │         │ 销售运营审核
         │    ┌────┴─────┐
         │    │          │
         │    ↓          ↓
         │ ┌──────┐  ┌────────┐
         │ │review│  │rejected│
         │ │ ed   │  └───┬────┘
         │ └──┬───┘      │ 销售修改后重提
         │    │          │ → submitted
         │    │ 提交超时  │
         │    ↓          │
         │ ┌──────┐      │
         └─│locked│◄─────┘
           └──────┘
         (超过30分钟自动锁定)
```

---

## 3.3 customer — 客户表

### 存在意义

管理所有潜在和成交客户的完整信息。这是**销售漏斗的基础数据**——每个客户从"新线索"到"已交付"的完整生命周期都在此记录。客户数据的核心价值在于：(1) 防止跟进遗漏——通过next_followup_at + 逾期检测；(2) 转化漏斗分析——按status统计各阶段客户数；(3) 渠道ROI分析——按source统计各渠道转化率。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 客户唯一ID |
| 2 | `name` | VARCHAR(50) | NOT NULL | — | 客户姓名（存储全名，查询时脱敏展示） |
| 3 | `phone` | VARCHAR(15) | NOT NULL / **INDEX** | — | 手机号（唯一性由应用层+索引保证） |
| 4 | `gender` | VARCHAR(6) | CHECK | NULL | 性别：male / female / other |
| 5 | `vehicle_id` | INTEGER | FK → vehicle.id | NULL | 意向车型 |
| 6 | `budget_min` | DECIMAL(10,2) | CHECK(>=0) | NULL | 预算下界（万元） |
| 7 | `budget_max` | DECIMAL(10,2) | CHECK(>=0) | NULL | 预算上界（万元） |
| 8 | `source` | VARCHAR(30) | NOT NULL / **CHECK** | 'walk_in' | 来源渠道：walk_in(自然进店) / online_leads(线上线索) / referral(老客推荐) / event(活动引流) / other(其他) |
| 9 | `level` | CHAR(1) | NOT NULL / **CHECK** / **INDEX** | 'B' | 意向等级：A(7天内可成交) / B(30天内) / C(30天+) / D(无效) |
| 10 | `status` | VARCHAR(20) | NOT NULL / **CHECK** / **INDEX** | 'new_lead' | 客户状态（见状态流转图） |
| 11 | `assigned_to` | INTEGER | FK → users.id / NOT NULL / **INDEX** | — | 负责销售顾问 |
| 12 | `first_contact_at` | DATETIME | — | NULL | 首次接触时间 |
| 13 | `last_followup_at` | DATETIME | **INDEX** | NULL | 最近一次跟进时间 |
| 14 | `next_followup_at` | DATETIME | **INDEX** | NULL | 计划下次跟进时间（逾期检测核心字段） |
| 15 | `is_overdue` | BOOLEAN | NOT NULL | FALSE | 是否跟进逾期（冗余字段，定时任务更新） |
| 16 | `overdue_days` | INTEGER | NOT NULL | 0 | 逾期天数（冗余字段，用于排序和展示） |
| 17 | `lost_reason` | VARCHAR(255) | — | NULL | 流失原因（状态变为lost时填写） |
| 18 | `tags` | VARCHAR(500) | — | NULL | 客户标签（JSON数组字符串，如["家庭用户","SUV偏好"]） |
| 19 | `notes` | TEXT | — | NULL | 备注 |
| 20 | `is_deleted` | BOOLEAN | NOT NULL / **INDEX** | FALSE | 软删除标记 |
| 21 | `created_at` | DATETIME | NOT NULL / **INDEX** | CURRENT_TIMESTAMP | 创建时间 |
| 22 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_customer` | id | PRIMARY KEY | 主键 |
| `idx_customer_phone` | phone | B-tree | 手机号搜索、去重判断 |
| `idx_customer_assigned_to` | assigned_to | B-tree | 按销售顾问筛选客户 |
| `idx_customer_status` | status | B-tree | 按状态筛选（漏斗分析） |
| `idx_customer_level` | level | B-tree | 按意向等级筛选 |
| `idx_customer_next_followup` | next_followup_at | B-tree | 逾期客户查询（核心查询） |
| `idx_customer_last_followup` | last_followup_at | B-tree | 按最近跟进时间排序 |
| `idx_customer_is_deleted` | is_deleted | B-tree | 过滤已删除客户 |
| `idx_customer_created_at` | created_at | B-tree | 按创建时间排序 |
| `idx_customer_source_status` | (source, status) | B-tree | 渠道+状态组合查询（渠道分析） |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_customer_vehicle` | vehicle_id | vehicle.id | SET NULL | CASCADE |
| `fk_customer_assigned` | assigned_to | users.id | RESTRICT | CASCADE |

### CHECK约束

```sql
gender IN ('male', 'female', 'other')  -- 允许NULL
source IN ('walk_in', 'online_leads', 'referral', 'event', 'other')
level IN ('A', 'B', 'C', 'D')
status IN ('new_lead', 'contacted', 'interested', 'test_drive_booked',
           'test_driven', 'ordered', 'delivered', 'lost')
budget_min >= 0
budget_max >= 0
is_overdue IN (0, 1)
overdue_days >= 0
is_deleted IN (0, 1)
```

### 状态流转图

```
  ┌──────────┐
  │ new_lead │  ← 销售录入（自然进店/线上线索/老客推荐/活动）
  │  新线索   │
  └────┬─────┘
       │ 销售首次联系
       ↓
  ┌──────────┐
  │contacted │
  │  已联系   │
  └────┬─────┘
       │
  ┌────┼──────────┐
  │    │          │
  ↓    ↓          ↓
┌────┐┌────────┐┌──────┐
│inte││contact ││ lost │ → 流失（记录lost_reason）
│res ││ ed     ││ 流失  │
│ted ││(待跟进) │└──────┘
│有意│└───┬────┘
│向   │   │ 定期跟进
└──┬─┘   ↓
   │  回到 contacted/interested
   │
   ↓
┌──────────────────┐
│test_drive_booked │ ← 客户预约试驾
│   预约试驾        │
└────────┬─────────┘
         │ test_drive表记录 actual_time
         ↓
┌──────────────┐
│ test_driven  │ ← 已完成试驾
│   已试驾      │
└──────┬───────┘
       │
  ┌────┼──────────┐
  │    │          │
  ↓    ↓          ↓
┌──────┐┌──────┐┌──────┐
│order ││consi ││ lost │
│ ed   ││dering││ 流失  │
│已下单││考虑中│└──────┘
└──┬───┘└──┬───┘
   │       │ 持续跟进
   │       ↓
   │   回到 interested / test_driven
   │
   ↓
┌──────────┐
│delivered │ ← 车辆交付完成（生命周期终点）
│  已交付   │
└──────────┘
```

---

## 3.4 vehicle — 车型表

### 存在意义

管理门店在售的新能源汽车车型信息。被 customer（意向车型）、orders（购买车型）、test_drive（试驾车型）三个核心表引用。店长通过此表维护当前在售车型——影响数据填报页和客户录入页的车型下拉列表。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 车型唯一ID |
| 2 | `name` | VARCHAR(100) | NOT NULL | — | 车型名称（如"ES6 行政版"） |
| 3 | `code` | VARCHAR(30) | NOT NULL / **UQ** | — | 车型编码（如"ES6_2025"） |
| 4 | `brand` | VARCHAR(50) | NOT NULL | — | 品牌名称 |
| 5 | `category` | VARCHAR(30) | NOT NULL / **CHECK** | 'SUV' | 车型分类：SUV / Sedan(轿车) / MPV / Coupe / Wagon |
| 6 | `energy_type` | VARCHAR(20) | NOT NULL / **CHECK** | 'BEV' | 能源类型：BEV(纯电) / PHEV(插混) / EREV(增程) / FCV(燃料电池) |
| 7 | `price_min` | DECIMAL(10,2) | NOT NULL / CHECK(>=0) | 0 | 官方最低售价（万元） |
| 8 | `price_max` | DECIMAL(10,2) | NOT NULL / CHECK(>=0) | 0 | 官方最高售价（万元） |
| 9 | `range_km` | INTEGER | — | NULL | 续航里程（km，CLTC标准） |
| 10 | `acceleration` | DECIMAL(4,2) | — | NULL | 百公里加速（秒） |
| 11 | `seats` | INTEGER | CHECK(>=2, <=9) | 5 | 座位数 |
| 12 | `image_url` | VARCHAR(255) | — | NULL | 车型图片URL |
| 13 | `is_active` | BOOLEAN | NOT NULL / **INDEX** | TRUE | 是否在售（FALSE=停售，不影响历史数据） |
| 14 | `sort_order` | INTEGER | NOT NULL | 0 | 排序序号（控制前端展示顺序） |
| 15 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| 16 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_vehicle` | id | PRIMARY KEY | 主键 |
| `uq_vehicle_code` | code | UNIQUE | 车型编码唯一 |
| `idx_vehicle_is_active` | is_active | B-tree | 筛选在售车型 |
| `idx_vehicle_category` | category | B-tree | 按分类筛选 |

### CHECK约束

```sql
category IN ('SUV', 'Sedan', 'MPV', 'Coupe', 'Wagon')
energy_type IN ('BEV', 'PHEV', 'EREV', 'FCV')
seats >= 2 AND seats <= 9
price_min >= 0
price_max >= 0
is_active IN (0, 1)
sort_order >= 0
```

---

## 3.5 orders — 订单表

### 存在意义

记录客户的正式购车订单。与 customer 表关联（一个客户可能多次下单），与 vehicle 表关联（订单对应具体车型）。订单数据用于：(1) 计算订单→交付转化率；(2) 统计销售收入；(3) 分析车型销售热度；(4) 销售顾问业绩计算。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 订单唯一ID |
| 2 | `order_no` | VARCHAR(30) | NOT NULL / **UQ** | — | 订单编号（格式：ORD + YYYYMMDD + 4位序号） |
| 3 | `customer_id` | INTEGER | FK → customer.id / NOT NULL / **INDEX** | — | 下单客户 |
| 4 | `vehicle_id` | INTEGER | FK → vehicle.id / NOT NULL | — | 购买车型 |
| 5 | `user_id` | INTEGER | FK → users.id / NOT NULL / **INDEX** | — | 成交销售顾问 |
| 6 | `order_status` | VARCHAR(20) | NOT NULL / **CHECK** / **INDEX** | 'pending' | 订单状态（见状态流转） |
| 7 | `total_amount` | DECIMAL(12,2) | NOT NULL / CHECK(>0) | — | 订单总金额（元） |
| 8 | `deposit_amount` | DECIMAL(10,2) | — | NULL | 定金金额（元） |
| 9 | `payment_method` | VARCHAR(20) | CHECK | NULL | 支付方式：full(全款) / loan(贷款) / lease(租赁) |
| 10 | `loan_bank` | VARCHAR(100) | — | NULL | 贷款银行（payment_method=loan时） |
| 11 | `order_date` | DATE | NOT NULL / **INDEX** | CURRENT_DATE | 下单日期 |
| 12 | `estimated_delivery` | DATE | — | NULL | 预计交付日期 |
| 13 | `actual_delivery` | DATE | — | NULL | 实际交付日期 |
| 14 | `delivery_delay_days` | INTEGER | — | NULL | 交付延迟天数（实际-预计） |
| 15 | `license_plate` | VARCHAR(20) | — | NULL | 上牌车牌号 |
| 16 | `insurance_company` | VARCHAR(100) | — | NULL | 保险公司 |
| 17 | `notes` | TEXT | — | NULL | 备注 |
| 18 | `is_deleted` | BOOLEAN | NOT NULL | FALSE | 软删除标记 |
| 19 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| 20 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_orders` | id | PRIMARY KEY | 主键 |
| `uq_orders_order_no` | order_no | UNIQUE | 订单编号唯一 |
| `idx_orders_customer_id` | customer_id | B-tree | 按客户查询其所有订单 |
| `idx_orders_user_id` | user_id | B-tree | 按销售顾问统计订单 |
| `idx_orders_order_status` | order_status | B-tree | 按状态筛选 |
| `idx_orders_order_date` | order_date | B-tree | 按日期汇总、趋势分析 |
| `idx_orders_vehicle_id` | vehicle_id | B-tree | 按车型统计订单量 |
| `idx_orders_status_date` | (order_status, order_date) | B-tree | 月度交付统计 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_orders_customer` | customer_id | customer.id | RESTRICT | CASCADE |
| `fk_orders_vehicle` | vehicle_id | vehicle.id | RESTRICT | CASCADE |
| `fk_orders_user` | user_id | users.id | RESTRICT | CASCADE |

### CHECK约束

```sql
order_no LIKE 'ORD%'
order_status IN ('pending', 'deposit_paid', 'loan_processing', 'ready_delivery',
                 'delivered', 'cancelled')
total_amount > 0
payment_method IN ('full', 'loan', 'lease')  -- 允许NULL
is_deleted IN (0, 1)
```

### 订单状态流转

```
  ┌──────────┐
  │ pending  │ ← 客户下单，待付定金
  │  待付定金 │
  └────┬─────┘
       │ 定金到账
       ↓
  ┌──────────────┐
  │ deposit_paid │
  │   定金已付     │
  └──────┬───────┘
         │
    ┌────┼──────────┐
    │    │          │
    ↓    ↓          ↓
┌──────┐┌──────┐┌──────────┐
│loan  ││full  ││ lease    │
│proce ││ paid ││ process  │
│ ssing││全款  ││ 租赁审批  │
│贷款中│└──┬───┘└────┬─────┘
└──┬───┘   │        │
   │       │        │
   └───────┼────────┘
           │ 款项到账完成
           ↓
  ┌────────────────┐
  │ ready_delivery │ ← 准备交车
  │   待交付        │
  └───────┬────────┘
          │ 车辆交付 + 填写actual_delivery
          ↓
  ┌───────────┐
  │ delivered │ ← 已交付（终点状态）
  │  已交付    │
  └───────────┘

  任意非终点状态 → cancelled（取消）
```

---

## 3.6 test_drive — 试驾表

### 存在意义

管理客户的试驾预约和实际试驾记录。核心价值：(1) 试驾排期——避免同一辆车同一时段被重复预约；(2) 转化率计算——试驾→订单转化率是新能源汽车销售的核心KPI；(3) 试驾资源利用率——统计每辆试驾车的日均使用次数，优化试驾车配置。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 试驾记录唯一ID |
| 2 | `customer_id` | INTEGER | FK → customer.id / NOT NULL / **INDEX** | — | 试驾客户 |
| 3 | `user_id` | INTEGER | FK → users.id / NOT NULL / **INDEX** | — | 陪同试驾的销售顾问 |
| 4 | `vehicle_id` | INTEGER | FK → vehicle.id / NOT NULL | — | 试驾车型 |
| 5 | `appoint_date` | DATE | NOT NULL | — | 预约试驾日期 |
| 6 | `appoint_time_slot` | VARCHAR(20) | NOT NULL / **CHECK** | — | 预约时段：09:00-10:00 / 10:00-11:00 / ... / 17:00-18:00 |
| 7 | `actual_start_time` | DATETIME | — | NULL | 实际开始试驾时间 |
| 8 | `actual_end_time` | DATETIME | — | NULL | 实际结束试驾时间 |
| 9 | `duration_minutes` | INTEGER | — | NULL | 试驾时长（分钟，冗余方便统计） |
| 10 | `route` | VARCHAR(255) | — | NULL | 试驾路线描述 |
| 11 | `status` | VARCHAR(20) | NOT NULL / **CHECK** / **INDEX** | 'appointed' | 状态（见状态流转） |
| 12 | `feedback` | TEXT | — | NULL | 客户试驾反馈 |
| 13 | `customer_rating` | INTEGER | CHECK(1-5) | NULL | 客户试驾体验评分（1-5星） |
| 14 | `converted_to_order` | BOOLEAN | NOT NULL | FALSE | 是否转化为订单（冗余，方便统计转化率） |
| 15 | `cancelled_reason` | VARCHAR(255) | — | NULL | 取消原因（status=cancelled时） |
| 16 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| 17 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_test_drive` | id | PRIMARY KEY | 主键 |
| `idx_td_customer_id` | customer_id | B-tree | 按客户查询试驾记录 |
| `idx_td_user_id` | user_id | B-tree | 按销售统计试驾量 |
| `idx_td_status` | status | B-tree | 按状态筛选 |
| `idx_td_appoint_date` | appoint_date | B-tree | 按日期查询排期 |
| `idx_td_vehicle_date_slot` | (vehicle_id, appoint_date, appoint_time_slot) | B-tree | 检查时间段+车辆的冲突（排期核心查询） |
| `idx_td_converted` | converted_to_order | B-tree | 统计试驾转化率 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_td_customer` | customer_id | customer.id | CASCADE | CASCADE |
| `fk_td_user` | user_id | users.id | RESTRICT | CASCADE |
| `fk_td_vehicle` | vehicle_id | vehicle.id | RESTRICT | CASCADE |

### CHECK约束

```sql
appoint_time_slot IN ('09:00-10:00', '10:00-11:00', '11:00-12:00',
                       '13:00-14:00', '14:00-15:00', '15:00-16:00',
                       '16:00-17:00', '17:00-18:00')
status IN ('appointed', 'confirmed', 'in_progress', 'completed', 'no_show', 'cancelled')
customer_rating >= 1 AND customer_rating <= 5  -- 允许NULL
converted_to_order IN (0, 1)
```

### 状态流转

```
  ┌───────────┐
  │ appointed │ ← 销售顾问为客户预约试驾
  │  已预约    │
  └─────┬─────┘
        │ 销售确认（提前1天电话确认）
        ↓
  ┌───────────┐       ┌──────────┐
  │ confirmed │──────►│cancelled │ ← 客户取消
  │  已确认    │       │  已取消   │
  └─────┬─────┘       └──────────┘
        │
        │ 客户到店，开始试驾
        ↓
  ┌────────────┐      ┌──────────┐
  │in_progress │─────►│ no_show  │ ← 客户未到
  │  试驾中     │      │  未到店   │
  └─────┬──────┘      └──────────┘
        │ 试驾结束
        ↓
  ┌───────────┐
  │ completed │ ← 试驾完成（记录反馈+评分）
  │  已完成    │
  └───────────┘
```

---

## 3.7 daily_report — 日报表

### 存在意义

存储AI生成的每日销售日报。不是每次重新生成就覆盖——保留生成历史，方便对比和回溯。日报是店长和管理层了解门店运营状况的核心信息载体。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 日报唯一ID |
| 2 | `report_date` | DATE | NOT NULL / **UQ** | — | 日报对应日期（同一天只存一份） |
| 3 | `generated_by` | INTEGER | FK → users.id / NOT NULL | — | 生成人（或系统自动则为NULL） |
| 4 | `title` | VARCHAR(200) | NOT NULL | — | 日报标题（如"重庆XXX体验中心销售日报 | 2026-07-29"） |
| 5 | `content` | TEXT | NOT NULL | — | 日报正文（Markdown格式） |
| 6 | `summary_data` | TEXT | NOT NULL | — | 日报核心数据JSON（方便程序读取，不需要解析Markdown） |
| 7 | `is_auto_generated` | BOOLEAN | NOT NULL | FALSE | 是否系统自动生成（TRUE=定时任务 / FALSE=手动触发） |
| 8 | `is_edited` | BOOLEAN | NOT NULL | FALSE | AI生成后是否被人工编辑过 |
| 9 | `edited_by` | INTEGER | FK → users.id | NULL | 编辑人 |
| 10 | `edited_at` | DATETIME | — | NULL | 编辑时间 |
| 11 | `send_status` | VARCHAR(20) | NOT NULL / **CHECK** | 'draft' | 发送状态：draft(草稿) / sent(已发送) / archived(已归档) |
| 12 | `sent_at` | DATETIME | — | NULL | 发送时间 |
| 13 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 生成时间 |
| 14 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### summary_data JSON结构

```json
{
  "store_visits": 32,
  "store_visits_wow": 0.14,
  "test_drives": 18,
  "test_drives_wow": 0.20,
  "orders": 5,
  "orders_wow": -0.17,
  "deliveries": 3,
  "deliveries_wow": 0,
  "test_drive_cvr": 0.278,
  "top_sales": [
    {"name": "张三", "orders": 2, "deliveries": 1},
    {"name": "李四", "orders": 1, "deliveries": 0}
  ],
  "overdue_followups": 3,
  "unreported_users": 0,
  "anomalies": ["试驾转化率低于上周均值35%"]
}
```

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_daily_report` | id | PRIMARY KEY | 主键 |
| `uq_dr_report_date` | report_date | UNIQUE | 同一天仅一份日报 |
| `idx_dr_send_status` | send_status | B-tree | 按发送状态筛选 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_dr_generator` | generated_by | users.id | SET NULL | CASCADE |
| `fk_dr_editor` | edited_by | users.id | SET NULL | CASCADE |

### CHECK约束

```sql
send_status IN ('draft', 'sent', 'archived')
is_auto_generated IN (0, 1)
is_edited IN (0, 1)
```

---

## 3.8 follow_up — 客户跟进表

### 存在意义

记录销售顾问每次与客户的沟通记录。这是**客户管理的核心操作表**——每次跟进都是一条新记录，形成客户的时间线。价值在于：(1) 防止跟进遗漏——每次记录设定next_followup_at；(2) 管理层监督——店长可查看每个销售的跟进活跃度；(3) 客户交接——新销售接手客户时可以查看完整跟进历史。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 跟进记录唯一ID |
| 2 | `customer_id` | INTEGER | FK → customer.id / NOT NULL / **INDEX** | — | 被跟进的客户 |
| 3 | `user_id` | INTEGER | FK → users.id / NOT NULL | — | 跟进人（销售顾问） |
| 4 | `contact_type` | VARCHAR(20) | NOT NULL / **CHECK** | — | 跟进方式：phone(电话) / wechat(微信) / in_store(到店) / test_drive(试驾) / sms(短信) / other |
| 5 | `direction` | VARCHAR(10) | NOT NULL / **CHECK** | 'outbound' | 方向：outbound(销售主动联系) / inbound(客户主动联系) |
| 6 | `content` | TEXT | NOT NULL | — | 跟进内容摘要（至少10字） |
| 7 | `customer_response` | VARCHAR(30) | CHECK | NULL | 客户反应：positive(积极) / neutral(中性) / negative(消极) / no_answer(未接) |
| 8 | `next_followup_at` | DATETIME | **INDEX** | NULL | 设定的下次跟进时间 |
| 9 | `next_followup_note` | VARCHAR(255) | — | NULL | 下次跟进备注（如"客户说下周二再联系"） |
| 10 | `duration_seconds` | INTEGER | — | NULL | 通话/沟通时长（秒） |
| 11 | `created_at` | DATETIME | NOT NULL / **INDEX** | CURRENT_TIMESTAMP | 跟进时间 |
| 12 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_follow_up` | id | PRIMARY KEY | 主键 |
| `idx_fu_customer_id` | customer_id | B-tree | 按客户查所有跟进（时间线） |
| `idx_fu_user_id` | user_id | B-tree | 按销售统计跟进量 |
| `idx_fu_next_followup` | next_followup_at | B-tree | 待跟进提醒列表 |
| `idx_fu_created_at` | created_at | B-tree | 按时间排序 |
| `idx_fu_customer_created` | (customer_id, created_at) | B-tree | 客户跟进时间线排序 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_fu_customer` | customer_id | customer.id | CASCADE | CASCADE |
| `fk_fu_user` | user_id | users.id | RESTRICT | CASCADE |

### CHECK约束

```sql
contact_type IN ('phone', 'wechat', 'in_store', 'test_drive', 'sms', 'other')
direction IN ('outbound', 'inbound')
customer_response IN ('positive', 'neutral', 'negative', 'no_answer')  -- 允许NULL
```

---

## 3.9 tasks — 任务表

### 存在意义

管理系统中的各类待办任务和提醒。包括：填报催办（销售顾问逾期未填报）、跟进提醒（客户跟进逾期）、审核待办（数据待审核）、异常处理待办等。任务表是销售运营日常工作流的驱动中心。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 任务唯一ID |
| 2 | `title` | VARCHAR(200) | NOT NULL | — | 任务标题 |
| 3 | `description` | TEXT | — | NULL | 任务详细描述 |
| 4 | `task_type` | VARCHAR(30) | NOT NULL / **CHECK** / **INDEX** | — | 任务类型（见下方枚举） |
| 5 | `priority` | VARCHAR(10) | NOT NULL / **CHECK** | 'medium' | 优先级：high(高) / medium(中) / low(低) |
| 6 | `status` | VARCHAR(20) | NOT NULL / **CHECK** / **INDEX** | 'pending' | 状态：pending(待处理) / in_progress(处理中) / completed(已完成) / dismissed(已忽略) |
| 7 | `assigned_to` | INTEGER | FK → users.id / **INDEX** | NULL | 任务负责人（NULL=系统任务/全员可见） |
| 8 | `created_by` | INTEGER | FK → users.id | NULL | 任务创建人（NULL=系统自动创建） |
| 9 | `related_type` | VARCHAR(30) | — | NULL | 关联实体类型：customer / sales / test_drive / orders / follow_up |
| 10 | `related_id` | INTEGER | — | NULL | 关联实体ID（跳转到具体记录） |
| 11 | `due_date` | DATETIME | **INDEX** | NULL | 截止时间 |
| 12 | `completed_at` | DATETIME | — | NULL | 完成时间 |
| 13 | `completed_by` | INTEGER | FK → users.id | NULL | 完成人 |
| 14 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| 15 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

### 任务类型枚举

| task_type | 含义 | 触发条件 | 默认优先级 |
|-----------|------|---------|-----------|
| `data_entry_reminder` | 填报提醒 | 每日18:00仍有销售未填报 | high |
| `data_review_pending` | 数据审核待办 | 销售提交数据后等待审核 | medium |
| `data_anomaly_alert` | 数据异常告警 | 某销售数据偏离历史均值>3σ | high |
| `followup_overdue` | 跟进逾期提醒 | 客户超过next_followup_at未跟进 | high |
| `followup_due_today` | 今日待跟进 | 客户的next_followup_at是今天 | medium |
| `test_drive_confirm` | 试驾确认提醒 | 试驾预约前1天提醒确认 | medium |
| `order_delivery_delay` | 交付延迟告警 | 超过estimated_delivery未交付 | high |
| `report_generation` | 日报生成 | 每日18:30自动触发 | low |
| `system_maintenance` | 系统维护 | 管理员手动创建 | low |
| `custom` | 自定义任务 | 用户手动创建 | medium |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_tasks` | id | PRIMARY KEY | 主键 |
| `idx_tasks_assigned_to` | assigned_to | B-tree | 按负责人筛选待办 |
| `idx_tasks_status` | status | B-tree | 按状态筛选 |
| `idx_tasks_task_type` | task_type | B-tree | 按类型筛选 |
| `idx_tasks_due_date` | due_date | B-tree | 按截止时间排序 |
| `idx_tasks_status_assignee` | (status, assigned_to) | B-tree | 某人的待处理任务列表 |
| `idx_tasks_related` | (related_type, related_id) | B-tree | 查某个实体的关联任务 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_tasks_assigned` | assigned_to | users.id | SET NULL | CASCADE |
| `fk_tasks_creator` | created_by | users.id | SET NULL | CASCADE |
| `fk_tasks_completer` | completed_by | users.id | SET NULL | CASCADE |

### CHECK约束

```sql
task_type IN ('data_entry_reminder', 'data_review_pending', 'data_anomaly_alert',
              'followup_overdue', 'followup_due_today', 'test_drive_confirm',
              'order_delivery_delay', 'report_generation', 'system_maintenance', 'custom')
priority IN ('high', 'medium', 'low')
status IN ('pending', 'in_progress', 'completed', 'dismissed')
```

---

## 3.10 ai_logs — AI调用日志表

### 存在意义

记录每一次AI接口调用的完整信息。核心用途：(1) 成本核算——统计Token消耗和调用次数；(2) 质量分析——对比Prompt和Response，优化Prompt模板；(3) 故障排查——当AI返回异常时回溯当时的数据和参数；(4) 安全审计——确保客户数据在发送给AI前已经脱敏。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 日志唯一ID |
| 2 | `user_id` | INTEGER | FK → users.id / NOT NULL / **INDEX** | — | 调用用户 |
| 3 | `type` | VARCHAR(30) | NOT NULL / **CHECK** / **INDEX** | — | 功能类型：report(日报生成) / suggestion(运营建议) / chat(智能问答) / excel_analysis(数据解读) / intent_parse(意图解析) / sql_generate(SQL生成) |
| 4 | `model` | VARCHAR(50) | NOT NULL | — | 使用的模型（如gpt-4o / claude-sonnet-4-6） |
| 5 | `provider` | VARCHAR(20) | NOT NULL | 'openai' | AI提供商：openai / anthropic / zhipu 等 |
| 6 | `system_prompt` | TEXT | — | NULL | System Prompt（用于调试优化） |
| 7 | `user_prompt_hash` | VARCHAR(64) | NOT NULL | — | 用户Prompt的SHA256哈希（去重和缓存判断） |
| 8 | `user_prompt_summary` | VARCHAR(500) | — | NULL | 用户Prompt摘要（脱敏后，方便浏览） |
| 9 | `response` | TEXT | — | NULL | AI完整返回内容 |
| 10 | `tokens_in` | INTEGER | NOT NULL | 0 | 输入Token数 |
| 11 | `tokens_out` | INTEGER | NOT NULL | 0 | 输出Token数 |
| 12 | `tokens_total` | INTEGER | NOT NULL | 0 | 总Token数（tokens_in + tokens_out） |
| 13 | `latency_ms` | INTEGER | NOT NULL | 0 | 响应延迟（毫秒） |
| 14 | `cost_estimate` | DECIMAL(10,6) | NOT NULL | 0 | 预估费用（美元，基于官方定价计算） |
| 15 | `is_error` | BOOLEAN | NOT NULL / **INDEX** | FALSE | 是否出错 |
| 16 | `error_type` | VARCHAR(50) | — | NULL | 错误类型：timeout / rate_limit / auth_error / api_error / parse_error |
| 17 | `error_message` | TEXT | — | NULL | 错误详细信息 |
| 18 | `retry_count` | INTEGER | NOT NULL | 0 | 重试次数 |
| 19 | `request_id` | VARCHAR(100) | — | NULL | AI提供商返回的request_id（用于联系厂商排查） |
| 20 | `created_at` | DATETIME | NOT NULL / **INDEX** | CURRENT_TIMESTAMP | 调用时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_ai_logs` | id | PRIMARY KEY | 主键 |
| `idx_ail_user_id` | user_id | B-tree | 按用户查AI使用量 |
| `idx_ail_type` | type | B-tree | 按功能类型统计 |
| `idx_ail_is_error` | is_error | B-tree | 筛选错误日志 |
| `idx_ail_created_at` | created_at | B-tree | 按时间统计 |
| `idx_ail_user_date` | (user_id, created_at) | B-tree | 用户AI使用量日统计 |
| `idx_ail_prompt_hash` | user_prompt_hash | B-tree | 重复Prompt检测（缓存） |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_ail_user` | user_id | users.id | CASCADE | CASCADE |

### CHECK约束

```sql
type IN ('report', 'suggestion', 'chat', 'excel_analysis', 'intent_parse', 'sql_generate')
tokens_in >= 0
tokens_out >= 0
tokens_total >= 0
latency_ms >= 0
cost_estimate >= 0
retry_count >= 0
is_error IN (0, 1)
```

---

## 3.11 system_logs — 系统日志表

### 存在意义

系统级的操作审计日志。记录每个用户的关键操作（登录、数据修改、配置变更、导出等）。价值在于：(1) 安全审计——谁在什么时间做了什么操作；(2) 问题排查——数据异常时可追溯是哪次操作导致的；(3) 合规要求——敏感操作（如删除用户、导出全量数据）必须有日志可查。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 日志唯一ID |
| 2 | `user_id` | INTEGER | FK → users.id | NULL | 操作用户（NULL=系统操作或未登录） |
| 3 | `action` | VARCHAR(50) | NOT NULL / **INDEX** | — | 操作类型（见下方枚举） |
| 4 | `target` | VARCHAR(50) | NOT NULL | — | 操作目标实体：users / sales / customer / orders / test_drive / settings / system |
| 5 | `target_id` | INTEGER | — | NULL | 操作目标ID |
| 6 | `detail` | TEXT | — | NULL | 操作详情JSON（记录变更前后的值） |
| 7 | `ip_address` | VARCHAR(45) | — | NULL | 请求IP |
| 8 | `user_agent` | VARCHAR(500) | — | NULL | 浏览器User-Agent |
| 9 | `status` | VARCHAR(10) | NOT NULL / **CHECK** | 'success' | 操作结果：success / failure |
| 10 | `error_message` | VARCHAR(500) | — | NULL | 失败原因 |
| 11 | `created_at` | DATETIME | NOT NULL / **INDEX** | CURRENT_TIMESTAMP | 操作时间 |

### 操作类型枚举

| action | 含义 | 记录时机 |
|--------|------|---------|
| `login` | 用户登录 | 登录成功/失败 |
| `logout` | 用户登出 | 主动登出 |
| `create` | 创建记录 | 任何实体的新增操作 |
| `update` | 更新记录 | 任何实体的修改操作 |
| `delete` | 删除记录 | 任何实体的软删除操作 |
| `export` | 导出数据 | 导出Excel / PDF / 备份 |
| `import` | 导入数据 | Excel批量导入 |
| `review` | 审核操作 | 销售运营审核/打回数据 |
| `config_change` | 配置变更 | 系统设置修改 |
| `ai_call` | AI调用 | 任何AI功能触发 |
| `report_generate` | 日报生成 | 日报生成触发 |
| `password_change` | 密码修改 | 用户修改密码 |
| `user_manage` | 用户管理 | 创建/编辑/停用用户 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_system_logs` | id | PRIMARY KEY | 主键 |
| `idx_sl_user_id` | user_id | B-tree | 按用户查操作日志 |
| `idx_sl_action` | action | B-tree | 按操作类型筛选 |
| `idx_sl_created_at` | created_at | B-tree | 按时间排序（主要查询维度） |
| `idx_sl_user_date` | (user_id, created_at) | B-tree | 用户操作日志时间线 |
| `idx_sl_target` | (target, target_id) | B-tree | 查某个实体的操作历史 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_sl_user` | user_id | users.id | SET NULL | CASCADE |

### CHECK约束

```sql
status IN ('success', 'failure')
```

---

## 3.12 upload_records — 上传记录表

### 存在意义

记录用户上传的所有文件。包括客户资料附件、Excel导入文件、头像图片等。用于文件管理和追溯——知道每个文件是谁上传的、什么时候上传的、用于什么目的。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 上传记录唯一ID |
| 2 | `user_id` | INTEGER | FK → users.id / NOT NULL / **INDEX** | — | 上传用户 |
| 3 | `file_name` | VARCHAR(255) | NOT NULL | — | 原始文件名 |
| 4 | `file_type` | VARCHAR(50) | NOT NULL | — | MIME类型（如 application/vnd.openxmlformats-officedocument.spreadsheetml.sheet） |
| 5 | `file_extension` | VARCHAR(20) | NOT NULL | — | 文件扩展名（如 .xlsx / .pdf / .jpg） |
| 6 | `file_size` | INTEGER | NOT NULL / CHECK(>0) | — | 文件大小（字节） |
| 7 | `file_path` | VARCHAR(500) | NOT NULL | — | 服务器存储路径 |
| 8 | `file_hash` | VARCHAR(64) | — | NULL | 文件SHA256哈希（去重校验） |
| 9 | `upload_type` | VARCHAR(30) | NOT NULL / **CHECK** | — | 上传类型：excel_import(Excel导入) / customer_attachment(客户附件) / avatar(头像) / backup(数据备份) / other |
| 10 | `related_type` | VARCHAR(30) | — | NULL | 关联实体类型 |
| 11 | `related_id` | INTEGER | — | NULL | 关联实体ID |
| 12 | `status` | VARCHAR(20) | NOT NULL / **CHECK** | 'uploaded' | 状态：uploaded(已上传) / processing(处理中) / processed(已处理) / failed(失败) |
| 13 | `error_message` | VARCHAR(500) | — | NULL | 处理失败原因 |
| 14 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 上传时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_upload_records` | id | PRIMARY KEY | 主键 |
| `idx_ur_user_id` | user_id | B-tree | 按用户查上传记录 |
| `idx_ur_upload_type` | upload_type | B-tree | 按上传类型筛选 |
| `idx_ur_status` | status | B-tree | 按处理状态筛选 |
| `idx_ur_created_at` | created_at | B-tree | 按时间排序 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_ur_user` | user_id | users.id | CASCADE | CASCADE |

### CHECK约束

```sql
upload_type IN ('excel_import', 'customer_attachment', 'avatar', 'backup', 'other')
status IN ('uploaded', 'processing', 'processed', 'failed')
file_size > 0
```

---

## 3.13 excel_records — Excel操作记录表

### 存在意义

专门记录Excel导入/导出操作。虽然upload_records也记录文件，但excel_records侧重**数据处理结果**——导入了多少行、成功多少行、失败原因是什么。这是数据运营的重要审计表——确保从Excel迁移到系统的数据可追溯。

### 字段定义

| 序号 | 字段名 | 类型 | 约束 | 默认值 | 说明 |
|------|--------|------|------|--------|------|
| 1 | `id` | INTEGER | **PK** / AUTOINCREMENT | — | 操作记录唯一ID |
| 2 | `user_id` | INTEGER | FK → users.id / NOT NULL / **INDEX** | — | 操作用户 |
| 3 | `operation` | VARCHAR(20) | NOT NULL / **CHECK** | — | 操作类型：import(导入) / export(导出) |
| 4 | `data_type` | VARCHAR(30) | NOT NULL / **CHECK** / **INDEX** | — | 数据类型：sales(销售数据) / customers(客户数据) / orders(订单数据) / all(全量备份) |
| 5 | `file_name` | VARCHAR(255) | NOT NULL | — | 文件名 |
| 6 | `file_path` | VARCHAR(500) | — | NULL | 文件路径（导出时是生成路径，导入时是上传路径） |
| 7 | `upload_record_id` | INTEGER | FK → upload_records.id | NULL | 关联的上传记录（导入时有，导出时为NULL） |
| 8 | `total_rows` | INTEGER | NOT NULL | 0 | 总行数 |
| 9 | `success_rows` | INTEGER | NOT NULL | 0 | 成功行数 |
| 10 | `error_rows` | INTEGER | NOT NULL | 0 | 失败行数 |
| 11 | `error_details` | TEXT | — | NULL | 错误详情JSON（记录每行失败原因） |
| 12 | `template_version` | VARCHAR(20) | — | NULL | 使用的模板版本号 |
| 13 | `status` | VARCHAR(20) | NOT NULL / **CHECK** | 'pending' | 操作状态：pending(待处理) / processing(处理中) / completed(已完成) / partial(部分成功) / failed(失败) |
| 14 | `started_at` | DATETIME | — | NULL | 开始处理时间 |
| 15 | `completed_at` | DATETIME | — | NULL | 完成时间 |
| 16 | `duration_ms` | INTEGER | — | NULL | 处理耗时（毫秒） |
| 17 | `created_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 记录创建时间 |
| 18 | `updated_at` | DATETIME | NOT NULL | CURRENT_TIMESTAMP | 记录更新时间 |

### 索引

| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| `pk_excel_records` | id | PRIMARY KEY | 主键 |
| `idx_er_user_id` | user_id | B-tree | 按用户历史操作 |
| `idx_er_data_type` | data_type | B-tree | 按数据类型统计 |
| `idx_er_operation` | operation | B-tree | 按导入/导出筛选 |
| `idx_er_status` | status | B-tree | 按处理状态筛选 |
| `idx_er_created_at` | created_at | B-tree | 按时间排序 |

### 外键

| 外键名 | 源字段 | 引用表.字段 | 删除规则 | 更新规则 |
|--------|--------|-----------|---------|---------|
| `fk_er_user` | user_id | users.id | CASCADE | CASCADE |
| `fk_er_upload` | upload_record_id | upload_records.id | SET NULL | CASCADE |

### CHECK约束

```sql
operation IN ('import', 'export')
data_type IN ('sales', 'customers', 'orders', 'all')
status IN ('pending', 'processing', 'completed', 'partial', 'failed')
total_rows >= 0
success_rows >= 0
error_rows >= 0
```

---

# 4. 索引设计汇总

## 4.1 全部索引清单

| 序号 | 表 | 索引名 | 字段 | 索引类型 | 驱动查询场景 |
|------|-----|--------|------|---------|------------|
| 1 | users | `pk_users` | id | PRIMARY KEY | 主键查询 |
| 2 | users | `uq_users_employee_id` | employee_id | UNIQUE | 登录（工号+密码） |
| 3 | users | `uq_users_phone` | phone | UNIQUE | 手机号登录/找回密码 |
| 4 | users | `idx_users_role` | role | B-tree | 设置页用户列表按角色筛选 |
| 5 | users | `idx_users_is_active` | is_active | B-tree | 筛选启用/停用用户 |
| 6 | users | `idx_users_created_at` | created_at | B-tree | 用户列表按创建时间排序 |
| 7 | sales | `pk_sales` | id | PRIMARY KEY | 主键查询 |
| 8 | sales | `uq_sales_user_date` | (user_id, report_date) | UNIQUE | 唯一约束 + 个人日数据查询 |
| 9 | sales | `idx_sales_report_date` | report_date | B-tree | 看板：每日汇总 GROUP BY date |
| 10 | sales | `idx_sales_user_id` | user_id | B-tree | 个人数据查询、修改 |
| 11 | sales | `idx_sales_status` | status | B-tree | 审核流程：待审核列表 |
| 12 | sales | `idx_sales_date_user` | (report_date, user_id) | B-tree | 日汇总 JOIN users |
| 13 | customer | `pk_customer` | id | PRIMARY KEY | 主键查询 |
| 14 | customer | `idx_customer_phone` | phone | B-tree | 搜索、去重检查 |
| 15 | customer | `idx_customer_assigned_to` | assigned_to | B-tree | 销售看自己的客户列表 |
| 16 | customer | `idx_customer_status` | status | B-tree | 漏斗分析、按状态筛选 |
| 17 | customer | `idx_customer_level` | level | B-tree | 按意向等级筛选 |
| 18 | customer | `idx_customer_next_followup` | next_followup_at | B-tree | **核心：逾期客户检测** |
| 19 | customer | `idx_customer_last_followup` | last_followup_at | B-tree | 按最近跟进时间排序 |
| 20 | customer | `idx_customer_is_deleted` | is_deleted | B-tree | 过滤已删除 |
| 21 | customer | `idx_customer_created_at` | created_at | B-tree | 按创建时间排序 |
| 22 | customer | `idx_customer_source_status` | (source, status) | B-tree | 渠道分析：各渠道各状态统计 |
| 23 | vehicle | `pk_vehicle` | id | PRIMARY KEY | 主键查询 |
| 24 | vehicle | `uq_vehicle_code` | code | UNIQUE | 车型编码唯一 |
| 25 | vehicle | `idx_vehicle_is_active` | is_active | B-tree | 筛选在售车型（下拉列表） |
| 26 | vehicle | `idx_vehicle_category` | category | B-tree | 按分类筛选 |
| 27 | orders | `pk_orders` | id | PRIMARY KEY | 主键查询 |
| 28 | orders | `uq_orders_order_no` | order_no | UNIQUE | 订单编号唯一 |
| 29 | orders | `idx_orders_customer_id` | customer_id | B-tree | 客户→订单关联查询 |
| 30 | orders | `idx_orders_user_id` | user_id | B-tree | 销售业绩统计 |
| 31 | orders | `idx_orders_order_status` | order_status | B-tree | 订单状态筛选 |
| 32 | orders | `idx_orders_order_date` | order_date | B-tree | 按日期统计订单量 |
| 33 | orders | `idx_orders_vehicle_id` | vehicle_id | B-tree | 车型销量统计 |
| 34 | orders | `idx_orders_status_date` | (order_status, order_date) | B-tree | 月度交付统计 |
| 35 | test_drive | `pk_test_drive` | id | PRIMARY KEY | 主键查询 |
| 36 | test_drive | `idx_td_customer_id` | customer_id | B-tree | 客户试驾历史 |
| 37 | test_drive | `idx_td_user_id` | user_id | B-tree | 销售试驾量统计 |
| 38 | test_drive | `idx_td_status` | status | B-tree | 按状态筛选 |
| 39 | test_drive | `idx_td_appoint_date` | appoint_date | B-tree | 每日试驾排期一览 |
| 40 | test_drive | `idx_td_vehicle_date_slot` | (vehicle_id, appoint_date, appoint_time_slot) | B-tree | **核心：试驾排期冲突检查** |
| 41 | test_drive | `idx_td_converted` | converted_to_order | B-tree | 试驾转化率统计 |
| 42 | daily_report | `pk_daily_report` | id | PRIMARY KEY | 主键查询 |
| 43 | daily_report | `uq_dr_report_date` | report_date | UNIQUE | 同一天不重复生成 |
| 44 | daily_report | `idx_dr_send_status` | send_status | B-tree | 筛选草稿/已发送 |
| 45 | follow_up | `pk_follow_up` | id | PRIMARY KEY | 主键查询 |
| 46 | follow_up | `idx_fu_customer_id` | customer_id | B-tree | 客户跟进时间线 |
| 47 | follow_up | `idx_fu_user_id` | user_id | B-tree | 销售跟进量统计 |
| 48 | follow_up | `idx_fu_next_followup` | next_followup_at | B-tree | 待跟进提醒 |
| 49 | follow_up | `idx_fu_created_at` | created_at | B-tree | 按时间排序 |
| 50 | follow_up | `idx_fu_customer_created` | (customer_id, created_at) | B-tree | 客户时间线排序 |
| 51 | tasks | `pk_tasks` | id | PRIMARY KEY | 主键查询 |
| 52 | tasks | `idx_tasks_assigned_to` | assigned_to | B-tree | 我的待办列表 |
| 53 | tasks | `idx_tasks_status` | status | B-tree | 按状态筛选 |
| 54 | tasks | `idx_tasks_task_type` | task_type | B-tree | 按类型筛选 |
| 55 | tasks | `idx_tasks_due_date` | due_date | B-tree | 按截止时间排序 |
| 56 | tasks | `idx_tasks_status_assignee` | (status, assigned_to) | B-tree | 某人的待处理任务 |
| 57 | tasks | `idx_tasks_related` | (related_type, related_id) | B-tree | 关联实体任务查询 |
| 58 | ai_logs | `pk_ai_logs` | id | PRIMARY KEY | 主键查询 |
| 59 | ai_logs | `idx_ail_user_id` | user_id | B-tree | 用户AI使用量 |
| 60 | ai_logs | `idx_ail_type` | type | B-tree | 按功能统计Token消耗 |
| 61 | ai_logs | `idx_ail_is_error` | is_error | B-tree | 筛选错误日志 |
| 62 | ai_logs | `idx_ail_created_at` | created_at | B-tree | 按时间统计 |
| 63 | ai_logs | `idx_ail_user_date` | (user_id, created_at) | B-tree | 用户日使用量统计 |
| 64 | ai_logs | `idx_ail_prompt_hash` | user_prompt_hash | B-tree | Prompt缓存命中检测 |
| 65 | system_logs | `pk_system_logs` | id | PRIMARY KEY | 主键查询 |
| 66 | system_logs | `idx_sl_user_id` | user_id | B-tree | 用户操作审计 |
| 67 | system_logs | `idx_sl_action` | action | B-tree | 按操作类型筛选 |
| 68 | system_logs | `idx_sl_created_at` | created_at | B-tree | 按时间排序（最高频） |
| 69 | system_logs | `idx_sl_user_date` | (user_id, created_at) | B-tree | 用户操作时间线 |
| 70 | system_logs | `idx_sl_target` | (target, target_id) | B-tree | 某个实体的操作历史 |
| 71 | upload_records | `pk_upload_records` | id | PRIMARY KEY | 主键查询 |
| 72 | upload_records | `idx_ur_user_id` | user_id | B-tree | 用户上传历史 |
| 73 | upload_records | `idx_ur_upload_type` | upload_type | B-tree | 按上传类型筛选 |
| 74 | upload_records | `idx_ur_status` | status | B-tree | 按处理状态筛选 |
| 75 | upload_records | `idx_ur_created_at` | created_at | B-tree | 按时间排序 |
| 76 | excel_records | `pk_excel_records` | id | PRIMARY KEY | 主键查询 |
| 77 | excel_records | `idx_er_user_id` | user_id | B-tree | 用户导入导出历史 |
| 78 | excel_records | `idx_er_data_type` | data_type | B-tree | 按数据类型统计 |
| 79 | excel_records | `idx_er_operation` | operation | B-tree | 导入/导出筛选 |
| 80 | excel_records | `idx_er_status` | status | B-tree | 按状态筛选 |
| 81 | excel_records | `idx_er_created_at` | created_at | B-tree | 按时间排序 |

**总计：81个索引，其中13个PRIMARY KEY，6个UNIQUE，62个B-tree。**

---

# 5. 外键关系汇总

## 5.1 外键一览表

| 序号 | 外键名 | 源表.字段 | → 引用表.字段 | ON DELETE | ON UPDATE | 说明 |
|------|--------|-----------|--------------|-----------|-----------|------|
| 1 | `fk_sales_user` | sales.user_id → users.id | CASCADE | CASCADE | 用户删除→级联删除其销售数据 |
| 2 | `fk_sales_reviewer` | sales.reviewed_by → users.id | SET NULL | CASCADE | 审核人被删→审核记录保留 |
| 3 | `fk_customer_vehicle` | customer.vehicle_id → vehicle.id | SET NULL | CASCADE | 车型被删→客户意向车型变NULL |
| 4 | `fk_customer_assigned` | customer.assigned_to → users.id | RESTRICT | CASCADE | 有客户的销售不能直接删除 |
| 5 | `fk_orders_customer` | orders.customer_id → customer.id | RESTRICT | CASCADE | 有订单的客户不能删除 |
| 6 | `fk_orders_vehicle` | orders.vehicle_id → vehicle.id | RESTRICT | CASCADE | 有订单的车型不能删除 |
| 7 | `fk_orders_user` | orders.user_id → users.id | RESTRICT | CASCADE | 有订单的销售不能直接删除 |
| 8 | `fk_td_customer` | test_drive.customer_id → customer.id | CASCADE | CASCADE | 客户被删→级联删除其试驾记录 |
| 9 | `fk_td_user` | test_drive.user_id → users.id | RESTRICT | CASCADE | 有试驾记录的销售不能删除 |
| 10 | `fk_td_vehicle` | test_drive.vehicle_id → vehicle.id | RESTRICT | CASCADE | 有试驾记录的车型不能删除 |
| 11 | `fk_dr_generator` | daily_report.generated_by → users.id | SET NULL | CASCADE | 生成人删除→日报保留 |
| 12 | `fk_dr_editor` | daily_report.edited_by → users.id | SET NULL | CASCADE | 编辑人删除→日报保留 |
| 13 | `fk_fu_customer` | follow_up.customer_id → customer.id | CASCADE | CASCADE | 客户删除→级联删除跟进记录 |
| 14 | `fk_fu_user` | follow_up.user_id → users.id | RESTRICT | CASCADE | 有跟进记录的销售不能删除 |
| 15 | `fk_tasks_assigned` | tasks.assigned_to → users.id | SET NULL | CASCADE | 负责人删除→任务变未分配 |
| 16 | `fk_tasks_creator` | tasks.created_by → users.id | SET NULL | CASCADE | 创建人删除→任务保留 |
| 17 | `fk_tasks_completer` | tasks.completed_by → users.id | SET NULL | CASCADE | 完成人删除→任务保留 |
| 18 | `fk_ail_user` | ai_logs.user_id → users.id | CASCADE | CASCADE | 用户删除→级联删除AI日志 |
| 19 | `fk_sl_user` | system_logs.user_id → users.id | SET NULL | CASCADE | 用户删除→日志保留（审计要求） |
| 20 | `fk_ur_user` | upload_records.user_id → users.id | CASCADE | CASCADE | 用户删除→级联删除上传记录 |
| 21 | `fk_er_user` | excel_records.user_id → users.id | CASCADE | CASCADE | 用户删除→级联删除Excel操作记录 |
| 22 | `fk_er_upload` | excel_records.upload_record_id → upload_records.id | SET NULL | CASCADE | 上传记录被删→Excel记录保留 |

## 5.2 删除规则决策说明

| 规则 | 使用场景 | 理由 |
|------|---------|------|
| **CASCADE** | sales, follow_up, ai_logs, upload_records, excel_records | 这些是用户的操作数据——用户删除后其个人操作数据无保留意义 |
| **RESTRICT** | customer.assigned_to, orders(FK), test_drive(FK) | 有业务关联时禁止直接删除——必须先处理关联数据（如重新分配客户） |
| **SET NULL** | 审核人、编辑人、任务负责人、system_logs.user_id | 保留业务记录但断开人员关联——满足审计追溯需求 |

---

# 6. 枚举值字典

## 6.1 全局枚举常量表

### 6.1.1 用户角色 (users.role)

| 值 | 中文 | 权限级别 | 说明 |
|-----|------|---------|------|
| `admin` | 管理员/销售运营 | 最高 | 全功能 + 用户管理 + 系统设置 |
| `manager` | 店长 | 高 | 全店数据可见 + 分析 + AI，不可管理用户 |
| `sales` | 销售顾问 | 低 | 仅自己的数据和客户 |

### 6.1.2 销售数据状态 (sales.status)

| 值 | 中文 | 可执行操作 |
|-----|------|----------|
| `submitted` | 已提交 | 30分钟内可修改；销售运营可审核/打回 |
| `reviewed` | 已审核 | 锁定不可修改 |
| `rejected` | 已打回 | 销售可修改后重新提交 |
| `locked` | 已锁定 | 超时自动锁定，需管理员解锁 |

### 6.1.3 客户状态 (customer.status)

| 值 | 中文 | 下一可流转状态 |
|-----|------|-------------|
| `new_lead` | 新线索 | contacted, lost |
| `contacted` | 已联系 | interested, lost |
| `interested` | 有意向 | test_drive_booked, contacted, lost |
| `test_drive_booked` | 预约试驾 | test_driven, lost |
| `test_driven` | 已试驾 | ordered, interested, lost |
| `ordered` | 已下单 | delivered, lost |
| `delivered` | 已交付 | (终点状态) |
| `lost` | 已流失 | new_lead (重新激活) |

### 6.1.4 客户来源渠道 (customer.source)

| 值 | 中文 | 说明 |
|-----|------|------|
| `walk_in` | 自然进店 | 客户主动到店 |
| `online_leads` | 线上线索 | 官网/App/小程序留资 |
| `referral` | 老客推荐 | 老客户介绍新客户 |
| `event` | 活动引流 | 车展/试驾会/社区活动 |
| `other` | 其他 | 其他渠道 |

### 6.1.5 客户意向等级 (customer.level)

| 值 | 中文 | 预计成交周期 | 跟进频率建议 |
|-----|------|------------|------------|
| `A` | 高意向 | ≤7天 | 每1-2天跟进一次 |
| `B` | 中意向 | ≤30天 | 每3-5天跟进一次 |
| `C` | 低意向 | >30天 | 每1-2周跟进一次 |
| `D` | 无效 | — | 不跟进 |

### 6.1.6 客户性别 (customer.gender)

| 值 | 中文 |
|-----|------|
| `male` | 男 |
| `female` | 女 |
| `other` | 其他 |

### 6.1.7 车型分类 (vehicle.category)

| 值 | 中文 | 典型车型 |
|-----|------|---------|
| `SUV` | 运动型多用途车 | ES6, ES8, EC7 |
| `Sedan` | 轿车 | ET5, ET7 |
| `MPV` | 多用途汽车 | — |
| `Coupe` | 轿跑 | EC7 |
| `Wagon` | 旅行车 | ET5 Touring |

### 6.1.8 能源类型 (vehicle.energy_type)

| 值 | 全称 | 说明 |
|-----|------|------|
| `BEV` | Battery Electric Vehicle | 纯电动 |
| `PHEV` | Plug-in Hybrid Electric Vehicle | 插电式混合动力 |
| `EREV` | Extended-Range Electric Vehicle | 增程式电动 |
| `FCV` | Fuel Cell Vehicle | 燃料电池 |

### 6.1.9 订单状态 (orders.order_status)

| 值 | 中文 | 说明 |
|-----|------|------|
| `pending` | 待付定金 | 客户已下单但未付定金 |
| `deposit_paid` | 定金已付 | 定金到账 |
| `loan_processing` | 贷款审批中 | 客户选择贷款购车 |
| `ready_delivery` | 待交付 | 款项到账，等待交车 |
| `delivered` | 已交付 | 车辆已交付（终点状态） |
| `cancelled` | 已取消 | 订单取消 |

### 6.1.10 支付方式 (orders.payment_method)

| 值 | 中文 |
|-----|------|
| `full` | 全款 |
| `loan` | 贷款 |
| `lease` | 租赁 |

### 6.1.11 试驾状态 (test_drive.status)

| 值 | 中文 | 说明 |
|-----|------|------|
| `appointed` | 已预约 | 销售为客户预约了试驾 |
| `confirmed` | 已确认 | 提前1天电话确认客户会来 |
| `in_progress` | 试驾中 | 客户正在试驾 |
| `completed` | 已完成 | 试驾完成（终点状态） |
| `no_show` | 未到店 | 客户未按预约时间到店 |
| `cancelled` | 已取消 | 客户或销售取消试驾 |

### 6.1.12 试驾时段 (test_drive.appoint_time_slot)

| 值 | 说明 |
|-----|------|
| `09:00-10:00` | 上午第一场 |
| `10:00-11:00` | 上午第二场 |
| `11:00-12:00` | 上午第三场 |
| `13:00-14:00` | 下午第一场 |
| `14:00-15:00` | 下午第二场 |
| `15:00-16:00` | 下午第三场 |
| `16:00-17:00` | 下午第四场 |
| `17:00-18:00` | 下午第五场 |

### 6.1.13 跟进方式 (follow_up.contact_type)

| 值 | 中文 | 说明 |
|-----|------|------|
| `phone` | 电话 | 电话沟通 |
| `wechat` | 微信 | 微信文字/语音 |
| `in_store` | 到店 | 客户来店面对面沟通 |
| `test_drive` | 试驾 | 试驾过程中的沟通 |
| `sms` | 短信 | 短信/企业微信消息 |
| `other` | 其他 | — |

### 6.1.14 跟进方向 (follow_up.direction)

| 值 | 中文 | 说明 |
|-----|------|------|
| `outbound` | 外呼 | 销售主动联系客户 |
| `inbound` | 来询 | 客户主动联系销售 |

### 6.1.15 客户反应 (follow_up.customer_response)

| 值 | 中文 | 说明 |
|-----|------|------|
| `positive` | 积极 | 客户态度积极，有推进可能 |
| `neutral` | 中性 | 客户态度中立 |
| `negative` | 消极 | 客户态度消极，可能流失 |
| `no_answer` | 未接 | 未联系上客户 |

### 6.1.16 日报发送状态 (daily_report.send_status)

| 值 | 中文 |
|-----|------|
| `draft` | 草稿 |
| `sent` | 已发送 |
| `archived` | 已归档 |

### 6.1.17 任务类型 (tasks.task_type)

| 值 | 中文 | 默认优先级 |
|-----|------|----------|
| `data_entry_reminder` | 填报提醒 | high |
| `data_review_pending` | 审核待办 | medium |
| `data_anomaly_alert` | 数据异常 | high |
| `followup_overdue` | 跟进逾期 | high |
| `followup_due_today` | 今日待跟进 | medium |
| `test_drive_confirm` | 试驾确认 | medium |
| `order_delivery_delay` | 交付延迟 | high |
| `report_generation` | 日报生成 | low |
| `system_maintenance` | 系统维护 | low |
| `custom` | 自定义 | medium |

### 6.1.18 任务优先级/状态 (tasks.priority / tasks.status)

**优先级**：`high`(高) / `medium`(中) / `low`(低)

**状态**：`pending`(待处理) / `in_progress`(处理中) / `completed`(已完成) / `dismissed`(已忽略)

### 6.1.19 AI功能类型 (ai_logs.type)

| 值 | 中文 | 说明 |
|-----|------|------|
| `report` | 日报生成 | 一键生成日报 |
| `suggestion` | 运营建议 | 基于30天数据的建议 |
| `chat` | 智能问答 | 自然语言查询 |
| `excel_analysis` | 数据解读 | 上传Excel分析 |
| `intent_parse` | 意图解析 | RAG流水线第一步 |
| `sql_generate` | SQL生成 | RAG流水线第二步 |

### 6.1.20 系统日志操作类型 (system_logs.action)

| 值 | 说明 |
|-----|------|
| `login` / `logout` | 登录/登出 |
| `create` / `update` / `delete` | CRUD操作 |
| `export` / `import` | 数据导入导出 |
| `review` | 审核操作 |
| `config_change` | 配置变更 |
| `ai_call` / `report_generate` | AI功能 |
| `password_change` | 密码修改 |
| `user_manage` | 用户管理 |

### 6.1.21 上传类型 (upload_records.upload_type)

| 值 | 说明 |
|-----|------|
| `excel_import` | Excel批量导入 |
| `customer_attachment` | 客户附件 |
| `avatar` | 头像 |
| `backup` | 数据备份文件 |
| `other` | 其他 |

### 6.1.22 Excel操作 (excel_records)

**operation**: `import`(导入) / `export`(导出)

**data_type**: `sales` / `customers` / `orders` / `all`

**status**: `pending` / `processing` / `completed` / `partial` / `failed`

---

# 7. 初始化种子数据

```sql
-- ============================================================
-- 种子数据：系统首次部署时自动执行
-- ============================================================

-- 7.1 默认门店
INSERT INTO vehicle (name, code, brand, category, energy_type, price_min, price_max, range_km, seats, is_active, sort_order)
VALUES
  ('ES6 行政版', 'ES6_2025', 'NEXPower', 'SUV', 'BEV', 33.80, 42.60, 625, 5, TRUE, 1),
  ('ES6 性能版', 'ES6_PERF_2025', 'NEXPower', 'SUV', 'BEV', 36.80, 45.60, 550, 5, TRUE, 2),
  ('ET5 标准版', 'ET5_2025', 'NEXPower', 'Sedan', 'BEV', 29.80, 36.80, 560, 5, TRUE, 3),
  ('ET5  touring', 'ET5T_2025', 'NEXPower', 'Wagon', 'BEV', 31.80, 38.80, 530, 5, TRUE, 4),
  ('ET7 旗舰版', 'ET7_2025', 'NEXPower', 'Sedan', 'BEV', 42.80, 52.60, 705, 5, TRUE, 5),
  ('ES8 旗舰版', 'ES8_2025', 'NEXPower', 'SUV', 'BEV', 45.80, 58.60, 605, 6, TRUE, 6),
  ('EC7 轿跑版', 'EC7_2025', 'NEXPower', 'Coupe', 'BEV', 39.80, 50.60, 590, 5, TRUE, 7),
  ('ET9 旗舰版', 'ET9_2025', 'NEXPower', 'Sedan', 'BEV', 78.80, 88.60, 720, 5, TRUE, 8);

-- 7.6 系统默认配置
INSERT INTO settings (key, value, description) VALUES
  ('submission_deadline', '18:00', '每日销售填报截止时间'),
  ('modification_lock_minutes', '30', '提交后允许修改的分钟数'),
  ('overdue_threshold_hours', '48', '客户未跟进多少小时后标记为逾期'),
  ('anomaly_detection_std', '3', '异常检测：偏离均值几个标准差'),
  ('daily_report_auto_time', '18:30', '每日日报自动生成时间'),
  ('data_retention_days', '365', '历史数据保留天数'),
  ('ai_provider', 'openai', 'AI提供商'),
  ('ai_model', 'gpt-4o', '使用的AI模型'),
  ('system_timezone', 'Asia/Shanghai', '系统时区');
```

---

# 8. SQLite建表语句（完整DDL）

```sql
-- ============================================================
-- Experience Center Sales Ops Copilot
-- 数据库初始化脚本 (SQLite 3.45+)
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ============================================================
-- 1. users — 用户表
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(50)  NOT NULL,
    employee_id     VARCHAR(20)  NOT NULL,
    phone           VARCHAR(15),
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'sales'
                        CHECK (role IN ('admin', 'manager', 'sales')),
    avatar_url      VARCHAR(255),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE
                        CHECK (is_active IN (0, 1)),
    last_login_at   DATETIME,
    last_login_ip   VARCHAR(45),
    password_changed_at DATETIME,
    login_attempts  INTEGER      NOT NULL DEFAULT 0
                        CHECK (login_attempts >= 0),
    locked_until    DATETIME,
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_employee_id ON users(employee_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_phone        ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role               ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active          ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_created_at         ON users(created_at);

-- ============================================================
-- 2. sales — 销售日报表
-- ============================================================
CREATE TABLE IF NOT EXISTS sales (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER      NOT NULL,
    report_date     DATE         NOT NULL,
    store_visits    INTEGER      NOT NULL DEFAULT 0
                        CHECK (store_visits >= 0 AND store_visits <= 100),
    test_drives     INTEGER      NOT NULL DEFAULT 0
                        CHECK (test_drives >= 0 AND test_drives <= 50),
    orders_count    INTEGER      NOT NULL DEFAULT 0
                        CHECK (orders_count >= 0 AND orders_count <= 50),
    deliveries      INTEGER      NOT NULL DEFAULT 0
                        CHECK (deliveries >= 0 AND deliveries <= 50),
    test_drive_cvr  DECIMAL(5,4),
    visit_to_drive_cvr DECIMAL(5,4),
    notes           TEXT,
    status          VARCHAR(20)  NOT NULL DEFAULT 'submitted'
                        CHECK (status IN ('submitted', 'reviewed', 'rejected', 'locked')),
    reviewed_by     INTEGER,
    reviewed_at     DATETIME,
    review_note     VARCHAR(500),
    is_anomaly      BOOLEAN      NOT NULL DEFAULT FALSE
                        CHECK (is_anomaly IN (0, 1)),
    anomaly_reason  VARCHAR(255),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sales_user_date    ON sales(user_id, report_date);
CREATE INDEX IF NOT EXISTS idx_sales_report_date        ON sales(report_date);
CREATE INDEX IF NOT EXISTS idx_sales_user_id            ON sales(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_status             ON sales(status);
CREATE INDEX IF NOT EXISTS idx_sales_date_user          ON sales(report_date, user_id);

-- ============================================================
-- 3. vehicle — 车型表
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicle (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(100) NOT NULL,
    code            VARCHAR(30)  NOT NULL,
    brand           VARCHAR(50)  NOT NULL,
    category        VARCHAR(30)  NOT NULL DEFAULT 'SUV'
                        CHECK (category IN ('SUV', 'Sedan', 'MPV', 'Coupe', 'Wagon')),
    energy_type     VARCHAR(20)  NOT NULL DEFAULT 'BEV'
                        CHECK (energy_type IN ('BEV', 'PHEV', 'EREV', 'FCV')),
    price_min       DECIMAL(10,2) NOT NULL DEFAULT 0
                        CHECK (price_min >= 0),
    price_max       DECIMAL(10,2) NOT NULL DEFAULT 0
                        CHECK (price_max >= 0),
    range_km        INTEGER,
    acceleration    DECIMAL(4,2),
    seats           INTEGER      DEFAULT 5
                        CHECK (seats >= 2 AND seats <= 9),
    image_url       VARCHAR(255),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE
                        CHECK (is_active IN (0, 1)),
    sort_order      INTEGER      NOT NULL DEFAULT 0
                        CHECK (sort_order >= 0),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vehicle_code        ON vehicle(code);
CREATE INDEX IF NOT EXISTS idx_vehicle_is_active         ON vehicle(is_active);
CREATE INDEX IF NOT EXISTS idx_vehicle_category          ON vehicle(category);

-- ============================================================
-- 4. customer — 客户表
-- ============================================================
CREATE TABLE IF NOT EXISTS customer (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(50)  NOT NULL,
    phone           VARCHAR(15)  NOT NULL,
    gender          VARCHAR(6)   CHECK (gender IN ('male', 'female', 'other')),
    vehicle_id      INTEGER,
    budget_min      DECIMAL(10,2) CHECK (budget_min >= 0),
    budget_max      DECIMAL(10,2) CHECK (budget_max >= 0),
    source          VARCHAR(30)  NOT NULL DEFAULT 'walk_in'
                        CHECK (source IN ('walk_in', 'online_leads', 'referral', 'event', 'other')),
    level           CHAR(1)      NOT NULL DEFAULT 'B'
                        CHECK (level IN ('A', 'B', 'C', 'D')),
    status          VARCHAR(20)  NOT NULL DEFAULT 'new_lead'
                        CHECK (status IN ('new_lead', 'contacted', 'interested',
                              'test_drive_booked', 'test_driven', 'ordered',
                              'delivered', 'lost')),
    assigned_to     INTEGER      NOT NULL,
    first_contact_at DATETIME,
    last_followup_at DATETIME,
    next_followup_at DATETIME,
    is_overdue      BOOLEAN      NOT NULL DEFAULT FALSE
                        CHECK (is_overdue IN (0, 1)),
    overdue_days    INTEGER      NOT NULL DEFAULT 0
                        CHECK (overdue_days >= 0),
    lost_reason     VARCHAR(255),
    tags            VARCHAR(500),
    notes           TEXT,
    is_deleted      BOOLEAN      NOT NULL DEFAULT FALSE
                        CHECK (is_deleted IN (0, 1)),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (vehicle_id)  REFERENCES vehicle(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id)   ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_customer_phone            ON customer(phone);
CREATE INDEX IF NOT EXISTS idx_customer_assigned_to      ON customer(assigned_to);
CREATE INDEX IF NOT EXISTS idx_customer_status           ON customer(status);
CREATE INDEX IF NOT EXISTS idx_customer_level            ON customer(level);
CREATE INDEX IF NOT EXISTS idx_customer_next_followup    ON customer(next_followup_at);
CREATE INDEX IF NOT EXISTS idx_customer_last_followup    ON customer(last_followup_at);
CREATE INDEX IF NOT EXISTS idx_customer_is_deleted       ON customer(is_deleted);
CREATE INDEX IF NOT EXISTS idx_customer_created_at       ON customer(created_at);
CREATE INDEX IF NOT EXISTS idx_customer_source_status    ON customer(source, status);

-- ============================================================
-- 5. orders — 订单表
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no        VARCHAR(30)  NOT NULL,
    customer_id     INTEGER      NOT NULL,
    vehicle_id      INTEGER      NOT NULL,
    user_id         INTEGER      NOT NULL,
    order_status    VARCHAR(20)  NOT NULL DEFAULT 'pending'
                        CHECK (order_status IN ('pending', 'deposit_paid', 'loan_processing',
                              'ready_delivery', 'delivered', 'cancelled')),
    total_amount    DECIMAL(12,2) NOT NULL CHECK (total_amount > 0),
    deposit_amount  DECIMAL(10,2),
    payment_method  VARCHAR(20)  CHECK (payment_method IN ('full', 'loan', 'lease')),
    loan_bank       VARCHAR(100),
    order_date      DATE         NOT NULL DEFAULT (date('now', 'localtime')),
    estimated_delivery DATE,
    actual_delivery DATE,
    delivery_delay_days INTEGER,
    license_plate   VARCHAR(20),
    insurance_company VARCHAR(100),
    notes           TEXT,
    is_deleted      BOOLEAN      NOT NULL DEFAULT FALSE
                        CHECK (is_deleted IN (0, 1)),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (customer_id) REFERENCES customer(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (vehicle_id)  REFERENCES vehicle(id)  ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (user_id)     REFERENCES users(id)    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_order_no      ON orders(order_no);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id         ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id             ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_status        ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_order_date          ON orders(order_date);
CREATE INDEX IF NOT EXISTS idx_orders_vehicle_id          ON orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_date         ON orders(order_status, order_date);

-- ============================================================
-- 6. test_drive — 试驾表
-- ============================================================
CREATE TABLE IF NOT EXISTS test_drive (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id     INTEGER      NOT NULL,
    user_id         INTEGER      NOT NULL,
    vehicle_id      INTEGER      NOT NULL,
    appoint_date    DATE         NOT NULL,
    appoint_time_slot VARCHAR(20) NOT NULL
                        CHECK (appoint_time_slot IN (
                            '09:00-10:00', '10:00-11:00', '11:00-12:00',
                            '13:00-14:00', '14:00-15:00', '15:00-16:00',
                            '16:00-17:00', '17:00-18:00')),
    actual_start_time DATETIME,
    actual_end_time   DATETIME,
    duration_minutes  INTEGER,
    route           VARCHAR(255),
    status          VARCHAR(20)  NOT NULL DEFAULT 'appointed'
                        CHECK (status IN ('appointed', 'confirmed', 'in_progress',
                              'completed', 'no_show', 'cancelled')),
    feedback        TEXT,
    customer_rating INTEGER      CHECK (customer_rating >= 1 AND customer_rating <= 5),
    converted_to_order BOOLEAN   NOT NULL DEFAULT FALSE
                        CHECK (converted_to_order IN (0, 1)),
    cancelled_reason VARCHAR(255),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (customer_id) REFERENCES customer(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (user_id)     REFERENCES users(id)    ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (vehicle_id)  REFERENCES vehicle(id)  ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_td_customer_id            ON test_drive(customer_id);
CREATE INDEX IF NOT EXISTS idx_td_user_id                ON test_drive(user_id);
CREATE INDEX IF NOT EXISTS idx_td_status                 ON test_drive(status);
CREATE INDEX IF NOT EXISTS idx_td_appoint_date           ON test_drive(appoint_date);
CREATE INDEX IF NOT EXISTS idx_td_vehicle_date_slot      ON test_drive(vehicle_id, appoint_date, appoint_time_slot);
CREATE INDEX IF NOT EXISTS idx_td_converted              ON test_drive(converted_to_order);

-- ============================================================
-- 7. daily_report — 日报表
-- ============================================================
CREATE TABLE IF NOT EXISTS daily_report (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    report_date     DATE         NOT NULL,
    generated_by    INTEGER,
    title           VARCHAR(200) NOT NULL,
    content         TEXT         NOT NULL,
    summary_data    TEXT         NOT NULL,
    is_auto_generated BOOLEAN    NOT NULL DEFAULT FALSE
                        CHECK (is_auto_generated IN (0, 1)),
    is_edited       BOOLEAN      NOT NULL DEFAULT FALSE
                        CHECK (is_edited IN (0, 1)),
    edited_by       INTEGER,
    edited_at       DATETIME,
    send_status     VARCHAR(20)  NOT NULL DEFAULT 'draft'
                        CHECK (send_status IN ('draft', 'sent', 'archived')),
    sent_at         DATETIME,
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (edited_by)    REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_dr_report_date      ON daily_report(report_date);
CREATE INDEX IF NOT EXISTS idx_dr_send_status            ON daily_report(send_status);

-- ============================================================
-- 8. follow_up — 客户跟进表
-- ============================================================
CREATE TABLE IF NOT EXISTS follow_up (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id     INTEGER      NOT NULL,
    user_id         INTEGER      NOT NULL,
    contact_type    VARCHAR(20)  NOT NULL
                        CHECK (contact_type IN ('phone', 'wechat', 'in_store',
                              'test_drive', 'sms', 'other')),
    direction       VARCHAR(10)  NOT NULL DEFAULT 'outbound'
                        CHECK (direction IN ('outbound', 'inbound')),
    content         TEXT         NOT NULL,
    customer_response VARCHAR(30) CHECK (customer_response IN ('positive', 'neutral',
                                          'negative', 'no_answer')),
    next_followup_at DATETIME,
    next_followup_note VARCHAR(255),
    duration_seconds INTEGER,
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (customer_id) REFERENCES customer(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (user_id)     REFERENCES users(id)    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fu_customer_id            ON follow_up(customer_id);
CREATE INDEX IF NOT EXISTS idx_fu_user_id                ON follow_up(user_id);
CREATE INDEX IF NOT EXISTS idx_fu_next_followup          ON follow_up(next_followup_at);
CREATE INDEX IF NOT EXISTS idx_fu_created_at             ON follow_up(created_at);
CREATE INDEX IF NOT EXISTS idx_fu_customer_created       ON follow_up(customer_id, created_at);

-- ============================================================
-- 9. tasks — 任务表
-- ============================================================
CREATE TABLE IF NOT EXISTS tasks (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    task_type       VARCHAR(30)  NOT NULL
                        CHECK (task_type IN ('data_entry_reminder', 'data_review_pending',
                              'data_anomaly_alert', 'followup_overdue', 'followup_due_today',
                              'test_drive_confirm', 'order_delivery_delay', 'report_generation',
                              'system_maintenance', 'custom')),
    priority        VARCHAR(10)  NOT NULL DEFAULT 'medium'
                        CHECK (priority IN ('high', 'medium', 'low')),
    status          VARCHAR(20)  NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'in_progress', 'completed', 'dismissed')),
    assigned_to     INTEGER,
    created_by      INTEGER,
    related_type    VARCHAR(30),
    related_id      INTEGER,
    due_date        DATETIME,
    completed_at    DATETIME,
    completed_by    INTEGER,
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (assigned_to)  REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (created_by)   REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (completed_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to         ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status              ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_task_type           ON tasks(task_type);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date            ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status_assignee     ON tasks(status, assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_related             ON tasks(related_type, related_id);

-- ============================================================
-- 10. ai_logs — AI调用日志表
-- ============================================================
CREATE TABLE IF NOT EXISTS ai_logs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER      NOT NULL,
    type            VARCHAR(30)  NOT NULL
                        CHECK (type IN ('report', 'suggestion', 'chat',
                              'excel_analysis', 'intent_parse', 'sql_generate')),
    model           VARCHAR(50)  NOT NULL,
    provider        VARCHAR(20)  NOT NULL DEFAULT 'openai',
    system_prompt   TEXT,
    user_prompt_hash VARCHAR(64) NOT NULL,
    user_prompt_summary VARCHAR(500),
    response        TEXT,
    tokens_in       INTEGER      NOT NULL DEFAULT 0
                        CHECK (tokens_in >= 0),
    tokens_out      INTEGER      NOT NULL DEFAULT 0
                        CHECK (tokens_out >= 0),
    tokens_total    INTEGER      NOT NULL DEFAULT 0
                        CHECK (tokens_total >= 0),
    latency_ms      INTEGER      NOT NULL DEFAULT 0
                        CHECK (latency_ms >= 0),
    cost_estimate   DECIMAL(10,6) NOT NULL DEFAULT 0
                        CHECK (cost_estimate >= 0),
    is_error        BOOLEAN      NOT NULL DEFAULT FALSE
                        CHECK (is_error IN (0, 1)),
    error_type      VARCHAR(50),
    error_message   TEXT,
    retry_count     INTEGER      NOT NULL DEFAULT 0
                        CHECK (retry_count >= 0),
    request_id      VARCHAR(100),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ail_user_id               ON ai_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_ail_type                  ON ai_logs(type);
CREATE INDEX IF NOT EXISTS idx_ail_is_error              ON ai_logs(is_error);
CREATE INDEX IF NOT EXISTS idx_ail_created_at            ON ai_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_ail_user_date             ON ai_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ail_prompt_hash           ON ai_logs(user_prompt_hash);

-- ============================================================
-- 11. system_logs — 系统日志表
-- ============================================================
CREATE TABLE IF NOT EXISTS system_logs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER,
    action          VARCHAR(50)  NOT NULL,
    target          VARCHAR(50)  NOT NULL,
    target_id       INTEGER,
    detail          TEXT,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    status          VARCHAR(10)  NOT NULL DEFAULT 'success'
                        CHECK (status IN ('success', 'failure')),
    error_message   VARCHAR(500),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sl_user_id                ON system_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sl_action                 ON system_logs(action);
CREATE INDEX IF NOT EXISTS idx_sl_created_at             ON system_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_sl_user_date              ON system_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_sl_target                 ON system_logs(target, target_id);

-- ============================================================
-- 12. upload_records — 上传记录表
-- ============================================================
CREATE TABLE IF NOT EXISTS upload_records (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER      NOT NULL,
    file_name       VARCHAR(255) NOT NULL,
    file_type       VARCHAR(50)  NOT NULL,
    file_extension  VARCHAR(20)  NOT NULL,
    file_size       INTEGER      NOT NULL CHECK (file_size > 0),
    file_path       VARCHAR(500) NOT NULL,
    file_hash       VARCHAR(64),
    upload_type     VARCHAR(30)  NOT NULL
                        CHECK (upload_type IN ('excel_import', 'customer_attachment',
                              'avatar', 'backup', 'other')),
    related_type    VARCHAR(30),
    related_id      INTEGER,
    status          VARCHAR(20)  NOT NULL DEFAULT 'uploaded'
                        CHECK (status IN ('uploaded', 'processing', 'processed', 'failed')),
    error_message   VARCHAR(500),
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ur_user_id                ON upload_records(user_id);
CREATE INDEX IF NOT EXISTS idx_ur_upload_type            ON upload_records(upload_type);
CREATE INDEX IF NOT EXISTS idx_ur_status                 ON upload_records(status);
CREATE INDEX IF NOT EXISTS idx_ur_created_at             ON upload_records(created_at);

-- ============================================================
-- 13. excel_records — Excel操作记录表
-- ============================================================
CREATE TABLE IF NOT EXISTS excel_records (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER      NOT NULL,
    operation       VARCHAR(20)  NOT NULL
                        CHECK (operation IN ('import', 'export')),
    data_type       VARCHAR(30)  NOT NULL
                        CHECK (data_type IN ('sales', 'customers', 'orders', 'all')),
    file_name       VARCHAR(255) NOT NULL,
    file_path       VARCHAR(500),
    upload_record_id INTEGER,
    total_rows      INTEGER      NOT NULL DEFAULT 0
                        CHECK (total_rows >= 0),
    success_rows    INTEGER      NOT NULL DEFAULT 0
                        CHECK (success_rows >= 0),
    error_rows      INTEGER      NOT NULL DEFAULT 0
                        CHECK (error_rows >= 0),
    error_details   TEXT,
    template_version VARCHAR(20),
    status          VARCHAR(20)  NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'processing', 'completed', 'partial', 'failed')),
    started_at      DATETIME,
    completed_at    DATETIME,
    duration_ms     INTEGER,
    created_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at      DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime')),

    FOREIGN KEY (user_id)          REFERENCES users(id)          ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (upload_record_id) REFERENCES upload_records(id)  ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_er_user_id                ON excel_records(user_id);
CREATE INDEX IF NOT EXISTS idx_er_data_type              ON excel_records(data_type);
CREATE INDEX IF NOT EXISTS idx_er_operation              ON excel_records(operation);
CREATE INDEX IF NOT EXISTS idx_er_status                 ON excel_records(status);
CREATE INDEX IF NOT EXISTS idx_er_created_at             ON excel_records(created_at);

-- ============================================================
-- 初始化种子数据
-- ============================================================

-- 默认车型数据（8款）
INSERT INTO vehicle (name, code, brand, category, energy_type, price_min, price_max, range_km, seats, is_active, sort_order) VALUES
  ('ES6 行政版',  'ES6_2025',      'NEXPower', 'SUV',   'BEV', 33.80, 42.60, 625, 5, 1, 1),
  ('ES6 性能版',  'ES6_PERF_2025', 'NEXPower', 'SUV',   'BEV', 36.80, 45.60, 550, 5, 1, 2),
  ('ET5 标准版',  'ET5_2025',      'NEXPower', 'Sedan', 'BEV', 29.80, 36.80, 560, 5, 1, 3),
  ('ET5 Touring','ET5T_2025',     'NEXPower', 'Wagon', 'BEV', 31.80, 38.80, 530, 5, 1, 4),
  ('ET7 旗舰版',  'ET7_2025',      'NEXPower', 'Sedan', 'BEV', 42.80, 52.60, 705, 5, 1, 5),
  ('ES8 旗舰版',  'ES8_2025',      'NEXPower', 'SUV',   'BEV', 45.80, 58.60, 605, 6, 1, 6),
  ('EC7 轿跑版',  'EC7_2025',      'NEXPower', 'Coupe', 'BEV', 39.80, 50.60, 590, 5, 1, 7),
  ('ET9 旗舰版',  'ET9_2025',      'NEXPower', 'Sedan', 'BEV', 78.80, 88.60, 720, 5, 1, 8);

-- 系统配置
INSERT INTO settings (key, value, description) VALUES
  ('submission_deadline',      '18:00',           '每日销售填报截止时间'),
  ('modification_lock_minutes','30',              '提交后允许修改的分钟数'),
  ('overdue_threshold_hours',  '48',              '客户未跟进多少小时后标记为逾期'),
  ('anomaly_detection_std',    '3',               '异常检测：偏离均值几个标准差'),
  ('daily_report_auto_time',   '18:30',           '每日日报自动生成时间'),
  ('data_retention_days',      '365',             '历史数据保留天数'),
  ('ai_provider',              'openai',          'AI提供商'),
  ('ai_model',                 'gpt-4o',          '使用的AI模型'),
  ('system_timezone',          'Asia/Shanghai',   '系统时区');

-- ============================================================
-- DDL 完成
-- ============================================================
```

---

> **文档结束。**
>
> **13张表完整设计：81个索引、22个外键、22组枚举值、9项种子配置、8款默认车型、完整DDL。**
>
> **下一步**：等待您的确认后，进入第四步——API接口设计。
