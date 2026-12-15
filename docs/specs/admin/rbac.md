# 规格 — 管理后台 RBAC

详见架构 Plan §15。

## 模型

| 表 / 概念 | 说明 |
|---|---|
| `con_roles` | 角色：`code` 唯一、`name`、`description`、`status`、`is_system` |
| `con_role_permissions` | 角色 ↔ 权限码；唯一 `(role_code, permission)` |
| `con_admins.role` | 指向角色 `code`（一期单角色） |
| `con_admin_site_scopes` | 非超管的站点范围 |

权限码目录为**代码常量**（稳定字符串）；角色可在后台维护「勾选哪些码」。

## 超管特例

- 角色码固定：`super_admin`，**名称固定「平台超管」**，`is_system=true`
- **自动拥有目录内全部权限**，不落可维护的权限勾选、不可改名、不可停用/删除
- 站点范围 = 全部（`site_scopes: ["*"]`），不写 `admin_site_scopes`

## 其它角色

- 可新建 / 改名称与说明 / 启停 / **分配权限码**
- 下线用 `status=disabled`，不物理删
- 种子：`site_ops`（站点运营）、`finance_ro`（财务只读）

## API（均需 `admin.manage`）

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/v1/admin/permissions` | 权限码目录（分组） |
| `GET` | `/api/v1/admin/roles` | 角色列表（含权限码；超管返回目录全集） |
| `POST` | `/api/v1/admin/roles` | 新建角色 + 初始权限 |
| `PATCH` | `/api/v1/admin/roles/{code}` | 改名称/说明/状态/权限；**拒绝对超管改名或改权限** |
| `GET/POST/PATCH` | `/api/v1/admin/admins…` | 管理账号维护 |

管理账号：创建 / 改角色、状态、密码、`site_ids`；不可改自己角色或停用自己；超管清空站点范围。

## 验收

- `GET /admin/me` → `permissions`、`site_scopes`（超管 `["*"]` 且含全部权限码）
- 写接口缺权限或站点越权 → 403
- 超管角色在 UI 仅展示，不可维护权限
