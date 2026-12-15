# frontend/admin

统一管理后台（Umi Max + Ant Design Pro Components）。

## 开发

先启动后端（默认 `http://127.0.0.1:8000`），再：

```bash
# 仓库根目录
pnpm install
pnpm --filter @arbin/control-admin dev
```

浏览器打开控制台提示的地址（一般为 `http://localhost:8000` 会被 umi 占用——若冲突会换端口）。  
接口通过 `.umirc.ts` 代理：`/api` → `http://127.0.0.1:8000`。

默认超管（backend 种子，见 `.env.example`）：

- 邮箱：`admin@example.com`
- 密码：`change-me-now`

## 已接通

- 登录 / `admin/me` + access 权限
- 站点列表 / 创建 / 绑域名
- 按站点创建套餐与积分包
