# 规格 — 轻量 AI 工具站

对应计划：[`.cursor/plans/海外轻量站矩阵.plan.md`](../../../.cursor/plans/海外轻量站矩阵.plan.md)。

命名：API `tool` id 用 **snake_case**；站点目录 / slug 用 **kebab-case**（例：`tone_shift` ↔ `tone-shift`，`seo_meta` ↔ `seo-meta`）。

## 工具

| tool id | 计费 | 说明 |
|---|---|---|
| `humanizer` | 每 500 字符 1 积分（最少 1） | 自然改写；不宣传过检测 |
| `detector` | 每次 1 积分 | 启发式分数 + 理由 |
| `tone_shift` | 同 humanizer | `options.tone` ∈ professional/casual/friendly/confident/concise/empathetic |
| `summarizer` | 同 humanizer | `options.length` ∈ short/medium |
| `seo_meta` | 每次 2 积分 | 返回 title / meta / og 字段 |

## API

- `GET /api/v1/sites/{site_id}/tools`
- `POST /api/v1/sites/{site_id}/tools/{tool}/quote`
- `POST /api/v1/sites/{site_id}/tools/{tool}/run`（需站点会员 JWT；先扣积分再执行，失败退款）

## LLM

- 默认 `LLM_PROVIDER=fake`
- 可选 `openai`（OpenAI 兼容：`LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL`）

## 前端

- **主壳**：共用 `@arbin/site-tool-next` + `@arbin/site-tool-ui`（不按站复制 Next/Astro 工程）
- **UI**：shadcn/ui + Tailwind v4（组件在 `packages/site-tool-ui/src/components/ui`）；Admin 仍用 Ant Design Pro，两套不混用
- 新增 shadcn 组件：`pnpm dlx shadcn@latest add <name> -c packages/site-tool-next`

- **内容**：可运营页/导航/Blocks 走 Payload；Next 按 `site_id` 拉取（ADR 006）
- **配置目录**：`frontend/site-apps/{humanizer,detector,tone-shift,summarizer,seo-meta}/`（kebab；tool id snake）— 仅 `site.config.json` + `.env*`
- 中英文：`@arbin/site-tool-ui` 文案为 `{en,zh}`；默认语言按浏览器语言 / 常见中文时区推断，可手动切换并写入 `localStorage`（`arbin_locale`）
- 站点解析：生产按 Host → `GET /api/v1/sites/resolve`；本地可用 `GET /api/v1/sites/slug/{slug}` / `?site_slug=`。外观来自 `con_site_brands`（见 [brand-and-domains](../sites/brand-and-domains.md)）



