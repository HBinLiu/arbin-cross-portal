# 环境与配置

将根目录 `.env.example` 复制为 `.env`。

| 变量 | 用途 |
|---|---|
| `APP_ENV` | `dev` / `prod`：`scripts/start-*.sh` 据此选热重载或生产启动 |
| `DATABASE_URL` | 平台库 Postgres（SQLAlchemy 连接串） |
| `REDIS_URL` | 队列 / 缓存（Celery；首期 worker 可后接） |
| `ADMIN_SESSION_SECRET` / `SITE_SESSION_SECRET` | 中台 admin 与站点会员 JWT 密钥（分开） |
| `BOOTSTRAP_SUPERADMIN_*` | API 启动时若不存在则种子超管 |
| `PAYMENT_PROVIDER` | 在选定 PSP 前固定为 `fake` |
| `LLM_PROVIDER` | 轻量工具：`fake`（默认）或 `openai` |
| `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL` | `openai` 时的兼容 API 配置 |
| `API_PORT` | API 监听端口（启动脚本，默认绑 127.0.0.1） |
| `ADMIN_PORT` | 管理后台开发服端口（默认 8001） |
| `CORS_ORIGINS` | 管理后台与各站前端来源 |

生产：本机安装 Nginx / Postgres / Redis；应用进程用 Compose。详见 `deploy/`。
