# 规格 — 管理后台 RBAC

详见架构 Plan §15。

## 角色

- `super_admin`：全部站点；含 `site.enter`、退款、调积分、`staff.manage`
- `site_ops`：授权站点；不可建站/停用站、不可退款/调积分/`site.enter`
- `finance_ro`：订单/收入/会员只读

## 验收

- `GET /api/v1/admin/me` 返回 `permissions` 与 `site_scopes`
- 写接口在缺少权限码或 `site_id` 越权时返回 403
