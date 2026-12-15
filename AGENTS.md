# Agent 说明 — arbin-cross-portal

## 目录

- `backend/` — FastAPI 中台（仅 Python 后端）
- `frontend/admin/` — Ant Design Pro 统一管理后台
- `frontend/site-apps/` — 站群前端；按工具类型分子目录
- `frontend/site-apps/example/` — 示范站（Astro `web/` + Next `app/`）
- `frontend/payload/` — Payload CMS
- `packages/commerce-sdk/` — 站点调用后端的 TS SDK
- `docs/` — 规格 / ADR（**正文中文**）

## 编码前

1. 阅读 `docs/overview.md` 以及相关的 `docs/specs/` 或 `docs/adr/`
2. 遵守 `.cursor/rules/`

## 硬性不变量

- 平台统一商户；订阅**不自动续费**
- 平台库用 **`site_id` 逻辑隔离** — 禁止一站一库
- 站点会员：邮箱登录，唯一约束 **`(site_id, email)`**，**不做跨站 SSO**
- `admin` ≠ 站点 `users`；仅 **super_admin** 可 `site.enter`
- 钱与权益只经 **`backend/`**；前端用 `commerce-sdk`
- PSP 暂缓 — 仅 **FakePaymentProvider**
- 新建表必须有 **`created_at` / `updated_at`**（默认 now；用 `TimestampMixin`）

## 工作流

1. 行为变更先改 spec/ADR
2. 金钱 / 隔离路径：先在 `backend/tests` 写 pytest
3. 不发明 `docs/overview.md` 已声明不做的能力

## Plans

架构方案：[`.cursor/plans/站群中台架构.plan.md`](.cursor/plans/站群中台架构.plan.md)。规格在 `docs/specs/`。
