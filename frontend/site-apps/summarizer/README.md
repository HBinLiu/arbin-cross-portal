# Briefly (`summarizer`)

配置目录；运行时为共用 Next（`packages/site-tool-next`）。

```bash
cp .env.example .env.local
# NEXT_PUBLIC_SITE_HOST=summarizer.localhost

pnpm dev:summarizer
```

本地端口 `3014`；经 `resolve?host=summarizer.localhost` 定站。
