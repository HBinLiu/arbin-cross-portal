# PlainlyWrite (`humanizer`)

轻量站：`humanizer`

## 开发

```bash
cp app/.env.example app/.env.local
# 填入 NEXT_PUBLIC_SITE_ID（中台创建的站点 id）

pnpm --filter @arbin/sites-humanizer-app dev
pnpm --filter @arbin/sites-humanizer-web dev
```

公开壳端口 `4311`，工具台 `3011`。
