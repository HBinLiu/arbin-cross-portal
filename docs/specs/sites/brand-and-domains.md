# 规格 — 站点品牌与域名（Host 解析）

对应规划：[`.cursor/plans/多站品牌复制部署.plan.md`](../../../.cursor/plans/多站品牌复制部署.plan.md)。

## 概念

| 概念 | 含义 |
|---|---|
| 工具模板 | `tool_id`（humanizer / detector / …），决定工具能力与默认外观 |
| 站点实例 | `con_sites` 一行：`site_id`、slug、name、`tool_id`、`category`、status |
| 域名 | `con_site_domains`：`host` ↔ `site_id`（可多别名） |
| 品牌 | `con_site_brands`：每站 1:1；Logo/主题/短文案 SoT 在中台，不在 Payload |
| 前端壳 | 共用 Next（`packages/site-tool-next`）；Payload 管可运营长内容，不管品牌 SoT（ADR 005） |

`category` = 字典大类（如 `tool`）；`tool_id` = 具体工具。二者并存。

## Host 规范化

查找与写入前：

1. trim、小写
2. 去掉端口（`example.com:443` → `example.com`）
3. 去掉末尾 `.`

`www` 与 apex：**各登一条** domain 行（创建/绑定时可一次写两条），不做隐式剥离。

## 公开 API

### `GET /api/v1/sites/resolve?host=`

- 规范化 host → 查 `con_site_domains` → 站 `status=active`
- 未知 host → **404**
- 站停用 → **403**（`site disabled`）
- 返回：`{ id, slug, name, category, tool_id, status, brand, locale_default }`
- `brand` 来自 `con_site_brands`；无行时用该 `tool_id` 的代码默认值合并结果（仍建议建站时写 brand 行）

### `GET /api/v1/sites/slug/{slug}`

本地开发回退；生产以 Host 为准。响应对齐 resolve（含 `tool_id`、`brand`）。路径段为 `slug`（不用 `by-slug`）。

## 管理 API



- `POST /api/v1/admin/sites`：可带 `tool_id`、初始 `brand`、`hosts[]`；创建时写 brand 行（缺省从 tool 默认）
- `POST /api/v1/admin/sites/{id}/clone`：新 slug/name；拷 `tool_id`、brand（可覆盖）、`allow_credits_without_sub`；**不**拷会员/订单/套餐；可带新 `hosts[]`
- `GET/PUT /api/v1/admin/sites/{id}/brand`
- `GET/POST/DELETE /api/v1/admin/sites/{id}/domains`

权限：`site.create`（创建/克隆）、`site.update`（brand/domains）。列表 scope 同现网。

## 隔离

会员/工具 API 的 `site_id` 只信任会话或服务端 Host 解析，不单信客户端 body/query（见 [site-id-isolation](../tenancy/site-id-isolation.md)）。

## 克隆与套餐

P0 不深拷套餐/积分包。克隆后若 `allow_credits_without_sub=true` 可用欢迎积分跑工具；否则 Admin 提示配置套餐。

## 验收

1. 创建站 A 绑 host，改 brand → resolve 返回对应 brand + tool_id  
2. 克隆站 B 换 brand → 两 host 皮肤不同、工具相同  
3. 同邮箱两站可分别注册  
4. 停用 A 后其 host resolve 失败  
5. 本地 `/sites/slug/{slug}` / `NEXT_PUBLIC_SITE_SLUG` 回退可用  

