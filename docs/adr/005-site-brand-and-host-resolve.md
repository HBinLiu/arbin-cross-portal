# ADR 005 — 站点品牌 SoT 与 Host 解析

## 状态

已采纳

## 背景

同类型工具站需多域名复制，每站可改名称/主题/Logo；运行时须按 Host 得到 `site_id` 与外观，且不依赖为每个域名复制前端工程。

## 决策

1. **模板 vs 实例**：`tool_id` 定工具能力；`con_sites` 为租户实例；同 `tool_id` 共享一套 Site App 部署。
2. **外观 SoT**：中台表 `con_site_brands`（每站一行）。不用 Payload 存主色/主题（长内容仍属 CMS，二期）。
3. **域名**：`con_site_domains` 登记 hostname↔site_id；DNS/TLS 仍运维侧。公开 `GET /sites/resolve?host=`。
4. **命名**：概念用 `brand`（不用 branding）；表名复数 `con_site_brands`，与 `con_sites` 等一致。

## 后果

- 创建/克隆可在单库事务内完成身份 + 域名 + 品牌。
- 工具台 resolve 不依赖 CMS 存活。
- 多主题预设（一站多套皮）不在本 ADR，后续另案扩展 brand。
