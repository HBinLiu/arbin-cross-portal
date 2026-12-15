# 总览

## 这是什么

`arbin-cross-portal` 是工具类站群的 **控制面（Control Plane / 统一中台）**：

- 统一交易：套餐（月/季/年，**不自动续费**）、积分包、订单；平台统一商户收款，按 `site_id` 归因
- 各站前台可插拔（Astro 公开壳 + Next 会员工具台）+ Headless CMS（Payload）
- 统一管理后台（Ant Design Pro）：站点、价格、会员、订单等

## 这不是什么

- 域名注册 / 绑定 / 证书管理（运维侧 Nginx/DNS 自行处理）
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
