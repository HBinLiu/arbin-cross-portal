# SignalCheck (`detector`)

轻量站：`detector`

## 开发

```bash
cp app/.env.example app/.env.local
# 填入 NEXT_PUBLIC_SITE_ID（中台创建的站点 id）

pnpm --filter @arbin/sites-detector-app dev
pnpm --filter @arbin/sites-detector-web dev
```

公开壳端口 `4312`，工具台 `3012`。
