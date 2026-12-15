# ADR 001 — 统一 Postgres + site_id 逻辑隔离

## 状态

已采纳

## 背景

需要跨站查看会员/订单/GMV，且平台统一商户履约需要清晰事务边界。

## 决策

平台业务使用**一个**数据库，行级用 `site_id` 隔离。CMS 使用同 Postgres 实例上的**独立 database**。工具业务数据后续可用 `app_*` schema。

### 表名前缀

| 前缀 | 范围 | 示例 |
|---|---|---|
| `con_` | Control Plane 中台（管理员、站点、会员、交易） | `con_admins`、`con_sites`、`con_orders` |
| `app_<tool>_` | 后续某工具业务表（或独立 schema `app_<tool>`） | `app_seo_jobs` |
| （CMS 库） | Payload 等 CMS，**不**与中台表混前缀 | 独立 database |

代码中通过 `app.db.table_name("admins")` → `con_admins` 统一拼接。

### 时间字段（强制）

每张业务表必须有 `created_at`、`updated_at`（`timestamptz`，默认 `now()`）。模型统一继承 `TimestampMixin`；Alembic 建表同步写出。见 `.cursor/rules/db-table-conventions.mdc`。

## 后果

报表与履约事务更简单。热点 `app_*` 以后可拆实例，但默认不做「一站一库」。同实例多业务靠前缀/schema 区分，避免表名冲突。
