# 检查清单 — 上线一个站点

1. 在管理后台创建站点（名称、slug、`tool_id`、类型 `category`、说明）；可选填写初始域名与品牌名
2. **中台登记域名**：站点 → 域名（`www` 与 apex 各一条）；运维侧配置 DNS / Nginx `server_name` / TLS（证书不由中台签发）
3. **品牌**：站点 → 品牌（Logo URL、主色、默认语言等）；存 `con_site_brands`
4. 配置套餐与积分包（从已有站「复制」不会拷套餐，需自行配置）
5. （二期）准备 Payload 长内容 / 种子
6. 冒烟：`resolve?host=` 返回正确 site/brand → 会员注册 → Fake 支付订阅 → 购积分 → 工具扣积分
7. 确认该站在后台会员/订单筛选中可见

本地无域名时：工具壳可用 `?site_slug=` 或 `NEXT_PUBLIC_SITE_SLUG` → `GET /sites/slug/{slug}`。


