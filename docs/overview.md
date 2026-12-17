# 总览

## 这是什么

`arbin-cross-portal` 是工具类站群的 **控制面（Control Plane / 统一中台）**：

- 统一交易：套餐（月/季/年，**不自动续费**）、积分包、订单；平台统一商户收款，按 `site_id` 归因
- 各站前台可插拔：默认 **Next 主壳**（按 Host/`tool_id` 多租户）+ Headless CMS（Payload）；品牌主题在中台 `con_site_brands`

- 统一管理后台（Ant Design Pro）：站点、价格、会员、订单等

## 这不是什么

- 域名向注册商购买 / 证书签发（运维侧 Nginx/DNS/certbot）；中台只做 **hostname ↔ site_id 登记** 与 Host 解析，不代购域名、不自动签证书
- 每站独立支付/会员系统
- 跨站会员 SSO / 统一会员账号
- 自动续费 / 签约代扣
- 具体支付渠道接入（寻汇 / TransferEasy 等暂缓）

## 角色

| 角色 | 存储 | 登录入口 |
|---|---|---|
| 中台管理员 `admin` | `con_admins` | 管理后台（Ant Design Pro） |
| 站点会员 | `con_site_users`（按站邮箱唯一） | 仅该站（邮箱） |
| 平台超管 | `con_admins` + `super_admin` | 管理后台；可用平台账号进站（admin 会话） |

## 管理后台权限粒度

**站点范围 × 权限码（RBAC）**。一期不做字段级、不做站内行级 ACL。详见 `docs/specs/admin/rbac.md` 与架构 Plan §15。

## 工程方法

**SDD + Superpowers + TDD**：规格/ADR 为产品真相；会话跟 Superpowers skills，默认 TDD（琐碎可豁免）。见 `AGENTS.md`、[ADR 001](adr/001-superpowers.md)。

