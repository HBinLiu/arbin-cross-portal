# ADR 005 — 工具站前端：Next 主壳 + Payload Headless

## 状态

已采纳（修订 ADR 003 中「Astro 公开壳 + Next 工具台」对**轻量工具站**的默认形态）

## 背景

工具站需要：顶栏（Logo/导航/语言/登录）、中部强交互工具台、登录后头像下拉与账号中心（积分/订单等）。另有可运营配置的静态/营销文案。Astro 适合少登录的内容站；用 Astro 扛会员壳会导致大量 islands，等同半套 React 应用。

## 决策

1. **默认 Site App 壳 = Next.js（App Router）** 单应用：`packages/site-tool-next`（按 Host/`tool_id` 多租户），不再为每站复制 `app/` 工程，也不再默认拆 Astro `web/`。
2. **UI = shadcn/ui + Tailwind**（落在 `site-tool-ui` / 主壳）；与 Admin 的 Ant Design Pro **隔离**，不混进工具站。
3. **可改内容（导航、长文、Blocks 等）= Payload Headless**；Next 按 `site_id` 拉取。品牌主题 SoT 仍为中台 `con_site_brands`（ADR 004）。
4. **Astro** 仅可选：几乎无登录、偏 SEO 内容的站点类型；**不是**轻量工具站默认栈。
5. 账号模型不变：`(site_id, email)`、无跨站 SSO、admin ≠ 会员（ADR 003 其余条款仍有效）。


## 后果

- 同域即可共享登录 Cookie；工具台与账号中心同属 Next。
- 目录上废弃 `frontend/site-apps/<tool>/{web,app}` 双包；每工具仅保留配置/环境样例（如 `site.config.json`）。
- 运维：按 `tool_id` 启共用 Next 进程（或合并进程），靠 Host 解析 `site_id`。
