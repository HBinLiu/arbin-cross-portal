# Agent 说明 — arbin-cross-portal

默认开发流程：[obra/superpowers](https://github.com/obra/superpowers) skills（brainstorm → 设计过目 → writing-plans → TDD → review → finish）。产品真相在 `docs/specs` / `docs/adr`（**不用** `docs/superpowers/specs` 作 SoT）。流程权威见 [ADR 001](docs/adr/001-superpowers.md)。

## Commands（优先参考）

```bash
# 测试
pnpm test:api
cd backend && PYTHONPATH=. .venv/bin/pytest -q
cd backend && PYTHONPATH=. .venv/bin/pytest -q tests/test_site_brand_domains.py
cd backend && PYTHONPATH=. .venv/bin/pytest -q tests/test_site_isolation.py

# 迁移
cd backend && PYTHONPATH=. .venv/bin/alembic upgrade head

# 本地进程
pnpm start:api       # :8000
pnpm start:admin     # :8001
pnpm start:sites     # Next 主壳多端口
pnpm dev:humanizer   # 单站示例
```

行为/API 改完前：跑与改动相关的 pytest（至少一条）；声称完成前勿跳过失败测试。

## Workflow

跟 Superpowers skills。本仓特例：

1. 设计批准后写入/更新 **`docs/specs/**` 或 ADR**（design 草稿不能代替规格入库）  
2. 实现默认 TDD（`/test-driven-development`）；琐碎文案/单行配置可跳过 brainstorm  
3. 遵守 `platform-invariants`；不发明 overview 已声明不做的能力  

Cursor：`/add-plugin superpowers`（或 Marketplace）。若 sessionStart 未自动注入 skills，手动 `/brainstorming` 等。

## 目录与栈

- `backend/` — FastAPI + SQLAlchemy + pytest  
- `frontend/admin/` — Ant Design Pro  
- `frontend/site-apps/` — 每工具配置；运行时 `packages/site-tool-next`（Next + shadcn/Tailwind）  
- `frontend/payload/` — Payload CMS  
- `packages/commerce-sdk/`、`site-tool-ui/`、`site-tool-next/`  
- `docs/specs/`、`docs/adr/`、`.cursor/rules/`、`.cursor/plans/`  

编码前读 `docs/overview.md` 与相关 spec/ADR；遵守 `.cursor/rules/`。

## 硬性不变量

- 平台统一商户；订阅**不自动续费**  
- 平台库 **`site_id` 逻辑隔离** — 禁止一站一库  
- 站点会员：`(site_id, email)` 唯一；**无跨站 SSO**  
- `admin` ≠ 站点 `users`；仅 **super_admin** 可 `site.enter`  
- 钱与权益只经 `backend/`；前端用 `commerce-sdk`  
- PSP 暂缓 — 仅 **FakePaymentProvider**  
- 新建表必须有 `created_at` / `updated_at`（`TimestampMixin`）  
- 履约对渠道支付单号幂等；查询用可信 `site_id`  

## Boundaries

| | |
|---|---|
| **Always** | 行为变更落盘 spec/ADR；实现走 TDD；查询带可信 `site_id`；完成前跑相关测试 |
| **Ask first** | 破坏性迁移、新增依赖、改 CI/部署、改 RBAC 模型、扩大需求范围 |
| **Never** | 提交密钥/`.env`；发明 overview 已声明不做的能力；未要求时 force push / 改 git config；伪造或只信客户端 body 的 `site_id` |

## 示例（site_id）

```python
# ✅ 会话或 Host resolve 得到的 site_id
site_id = current_site.id

# ❌ 信任请求体里的 site_id 做隔离
site_id = body.site_id
```

## Plans

- 架构：[站群中台架构.plan.md](.cursor/plans/站群中台架构.plan.md)  
- 规格：`docs/specs/`  
- 流程定案：[ADR 001](docs/adr/001-superpowers.md)  

