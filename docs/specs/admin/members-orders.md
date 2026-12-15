# 规格 — 管理后台会员与订单

## 目的

运营在中台按站查看会员与订单；权限码 `member.read` / `member.write` / `order.read`，并受 `admin_site_scopes` 约束（超管全部站）。

## API

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| `GET` | `/api/v1/admin/members` | `member.read` | 分页列表；可选 `site_id` / `q`（邮箱）/ `status` |
| `PATCH` | `/api/v1/admin/members/{id}` | `member.write` | 改 `status`（`active`/`disabled`） |
| `GET` | `/api/v1/admin/orders` | `order.read` | 分页列表；可选 `site_id` / `status` / `sku_type` |

列表响应：`{ items, total, limit, offset }`。非超管未传 `site_id` 时仅返回授权站内数据；传他站 `site_id` → 403。

## 展示字段

- 会员：邮箱、站点、状态、积分余额、注册时间
- 订单：站点、会员邮箱、SKU 类型、金额、状态、创建时间

## 不做（一期）

- 退款 UI（`order.refund` 接口可二期）
- 人工调积分 UI（`credit.adjust`）
- 跨站会员合并
