# frontend/site-apps

每 **工具类型** 一份配置目录（不是独立前端工程）。运行时是共用 Next：`packages/site-tool-next`。

```text
frontend/site-apps/
  humanizer/      # 降 AI 味 — PlainlyWrite
  detector/       # 轻检测 — SignalCheck
  tone-shift/     # 语气转换 — ToneShift（toolId: tone_shift）
  summarizer/     # 长文摘要 — Briefly
  seo-meta/       # SEO Meta — MetaSpark（toolId: seo_meta）
```

每目录：

- `site.config.json` — `toolId` / 展示名 / 本地端口
- `.env.example` → 复制为 `.env.local`（`NEXT_PUBLIC_SITE_SLUG`、API）

命名：目录 / slug = kebab-case；API `tool` id = snake_case。

启动：`./scripts/start-site.sh <tool|all>` 或 `pnpm start:sites`。

会员、积分、工具调用一律经 `@arbin/commerce-sdk` → `backend/`。见 ADR 006 与 `docs/specs/tools/light-ai-tools.md`。
