# 规格 — 工具站 Site Shell（落地 / 工具 / 账号）

设计稿：[docs/superpowers/specs/2026-12-17-site-shell-landing-design.md](../../superpowers/specs/2026-12-17-site-shell-landing-design.md)。  
栈与目录：ADR 006、`.cursor/rules/site-frontend.mdc`。品牌主题：`docs/specs/sites/brand-and-domains.md`。

## Context / Non-goals

**做：** 共用 Next 主壳上的全局顶栏、故事落地页、独立工具页、登录、精简账号中心（积分/订单/资料）。  
**不做（本期）：** 工具历史、发票、优惠券、站内消息、开发者 API、参考站式搜索/VIP 金钮、Payload 运营故事块、为每站复制前端工程、工具站引入 Ant Design。

## Actors

- 访客（未登录）
- 站点会员（`(site_id, email)`，无跨站 SSO）
- 系统：Host/`slug` resolve → brand + `tool_id`

## Invariants

- 查询与下单带可信 `site_id`（会话或 Host resolve），不信客户端随意传的 `site_id`
- 订阅/积分无自动续费（平台不变量）
- 工具站 UI 只用 shadcn/Tailwind；Admin 栈隔离
- 品牌 SoT 在 `con_site_brands`，经 resolve 合并

## Routes

| 路径 | 行为 |
|---|---|
| `GET /` | 故事落地；中英切换；CTA 进入 `/tool` |
| `GET /tool` | 工具台；未登录可浏览；执行需登录则导向 `/login?next=/tool` |
| `GET /login` | 会员登录/注册（现有 commerce-sdk）；支持 `next` |
| `GET /account` | 资料；需登录 |
| `GET /account/credits` | 积分余额 + 购积分/套餐入口；需登录 |
| `GET /account/orders` | 本站订单列表；需登录 |

未登录访问 `/account*` → 重定向 `/login?next=<原路径>`。

## Header

- 左：品牌 Logo/名称 → `/`
- 中：导航 Home · Tool · Pricing（Pricing → `/account/credits`）
- 右：语言（`en`/`zh`，`arbin_locale`）· 未登录「登录」· 已登录头像下拉
- 下拉：邮箱、积分摘要、可选订阅摘要、「获取积分」、账号、订单、退出

## Landing sections

固定顺序：英雄（品牌 + 承诺 + CTA）→ 痛点 → 怎么用 → 信任（积分透明、按站账号、无自动续费）→ 收束 CTA。  
英雄区不放工具表单。文案中英同等；合规：不承诺检测绕过。

## Tool page

仅工具交互（输入/选项/输出/扣积分估计/执行）。语言与登录不在页内重复实现。

## Account shell

顶栏 + 左侧菜单（资料 / 积分 / 订单）+ 主区。数据经 commerce-sdk，按当前站隔离。

## Acceptance

1. humanizer：上述路由与顶栏/下拉/账号三页可用，中英切换正常  
2. `/tool` 无页内登录表单；登录门闸与 `next` 回跳正确  
3. 主题仍来自 resolve brand  
4. 矩阵其它 `tool_id` 可复用同一壳（文案与工具字段可配置）  
