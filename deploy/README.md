# Deploy

## Production（定案）

| Component | Where |
|---|---|
| Nginx, PostgreSQL, Redis | Host install (one-time) |
| control-api, admin, payload, sites | Docker Compose |

1. Install Postgres / Redis / Nginx on the server
2. Create DB `arbin_platform`（以及后续 `arbin_cms`）
3. Copy `.env.example` → `.env` and point `DATABASE_URL` / `REDIS_URL` at host services
4. `docker compose -f deploy/docker-compose.yml up -d --build`
5. Configure `server_name` per site (see `nginx.site.example.conf`); certbot for TLS

## 本地开发

开发环境**不使用 Docker**。在本机用命令行安装并启动 Postgres / Redis（如 `brew services start postgresql@16 redis`），再 `pnpm start:api` / `pnpm start:admin`。`.env` 中的 `DATABASE_URL` / `REDIS_URL` 指向本机服务即可。
