# Briefly (`summarizer`)

轻量站：`summarizer`

## 开发

```bash
cp app/.env.example app/.env.local
# 填入 NEXT_PUBLIC_SITE_ID（中台创建的站点 id）

pnpm --filter @arbin/sites-summarizer-app dev
pnpm --filter @arbin/sites-summarizer-web dev
```

公开壳端口 `4314`，工具台 `3014`。
