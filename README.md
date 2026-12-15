# arbin-cross-portal

工具类站群的 **Control Plane（统一中台）**：平台收款与会员/积分/订单统一；各站前台与内容可插拔差异化。

## 目录划分

```text
backend/                 Python 中台 API（FastAPI）——单独后端
frontend/
  admin/                 统一管理后台（Ant Design Pro）
  payload/               Payload CMS
  site-apps/             站群前端（按工具类型分子目录）
    example/             示范工具站
      web/               Astro 公开壳
      app/               Next 会员工具台
packages/commerce-sdk/   站点调用后端的 TS SDK
deploy/                  Compose / Nginx 样例
docs/                    规格、ADR、手册
```

## 定案摘要

- 后端：`backend/` — Python 3.12 + FastAPI + SQLAlchemy 2
- 管理后台：`frontend/admin/` — Ant Design Pro
- 站点：Astro 公开壳 + Next 工具台；CMS Payload
- 账号：各站独立邮箱；平台 staff 与会员分离；超管可进站
- 支付：一期 FakeProvider；PSP 暂不定
- 部署：本机 Nginx/Postgres/Redis + 应用 Compose

## 本地启动

```bash
cp .env.example .env
# 准备 Postgres，并在 backend 安装 .venv 后：
#   cd backend && python3 -m venv .venv && .venv/bin/pip install ... && .venv/bin/alembic upgrade head

pnpm install
# 在 .env 中设置 APP_ENV=dev|prod，再分别启动：
pnpm start:api      # scripts/start-api.sh → :8000
pnpm start:admin    # scripts/start-admin.sh → :8001
pnpm test:api
```

## 工程方法

SDD + 选择性 TDD；见 `docs/`、`AGENTS.md`、`.cursor/rules/`。