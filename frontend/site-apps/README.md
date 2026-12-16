# frontend/site-apps

站群前端根目录。按 **工具类型** 分子文件夹。

```text
frontend/site-apps/
  humanizer/      # 降 AI 味 — PlainlyWrite
  detector/       # 轻检测 — SignalCheck
  tone-shift/     # 语气转换 — ToneShift（toolId: tone_shift）
  summarizer/     # 长文摘要 — Briefly
  seo-meta/       # SEO Meta — MetaSpark（toolId: seo_meta）
```

命名约定：目录 / 站点 slug 用 kebab-case；API `tool` id 用 snake_case（如 `tone_shift`、`seo_meta`）。

每个类型：

- `web/` — Astro 公开壳
- `app/` — 启动共用 Next 工具台（`@arbin/site-tool-next`）
- `site.config.json` — toolId / 端口

会员、积分、工具调用一律经 `@arbin/commerce-sdk` → `backend/`。

详见 `docs/specs/tools/light-ai-tools.md`。
