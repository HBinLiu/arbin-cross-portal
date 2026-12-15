# 运维手册（初稿）

- API 不可用：检查 Compose 中的 `control-api`、容器到本机 Postgres/Redis 的连通性
- 非生产环境仅使用 Fake 支付；未写 ADR 前不要接真实 PSP
- 域名：更新 Nginx `server_name` + certbot；DNS 生效后在后台把域名标为已校验
- 备份：定期对 `arbin_platform`（及 CMS 库）做 `pg_dump`
