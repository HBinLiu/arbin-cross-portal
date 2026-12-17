# ADR 004 — Site App 与账号模型

## 状态

已采纳

## 背景

工具站差异大（内容 + 控制台）。会员身份不能跨站共用。

## 决策

- 站点应用：轻量工具站默认 **Next 主壳**（`packages/site-tool-next`）+ Payload 内容；交易经 commerce-sdk → FastAPI（前端栈详见 [ADR 006](006-next-shell-payload-cms.md)）
- 会员：邮箱登录，唯一约束 `(site_id, email)`，**不做跨站 SSO**
- 员工与会员分表；仅 `super_admin` 拥有 `site.enter`


## 后果

同一邮箱可在 A/B 两站分别注册为无关账号。会话 Cookie 必须绑定 `site_id`。
