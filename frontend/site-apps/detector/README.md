# SignalCheck (`detector`)

配置目录；运行时为共用 Next（`packages/site-tool-next`）。

```bash
cp .env.example .env.local
# NEXT_PUBLIC_SITE_HOST=detector.localhost

pnpm dev:detector
```

本地端口 `3012`；经 `resolve?host=detector.localhost` 定站。
