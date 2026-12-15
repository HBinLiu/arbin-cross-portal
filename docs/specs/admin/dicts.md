# 数据字典

## 目的

下拉选项（如站点「类型」）不硬编码在前端，统一落库维护（参考若依 / Jeecg 的字典类型 + 字典项）。

## 模型

| 表 | 含义 |
|---|---|
| `con_dict_types` | 字典类型：`code`（唯一，如 `site_category`）、`name`、`status` |
| `con_dict_items` | 字典项：归属 `type_code`，`value` / `label` / `sort` / `status`；唯一 `(type_code, value)` |

## 内置字典

| code | 用途 | 业务字段 |
|---|---|---|
| `site_category` | 站点类型 | `con_sites.category` |

## 行为

- 表单选项：`GET /api/v1/admin/dicts/{code}/options` → `{ label, value }[]`（仅 `status=active`）
- 维护：超管（`dict.manage`）可增改类型与项；下线用 `status=disabled`，**不提供物理删除**（避免业务字段已存 `value` 后出现孤儿引用）
- 类型 `code`、项 `value` 创建后不可改；可改名称 / 标签 / 排序 / 说明 / 状态
- 启动种子：若不存在则写入 `site_category`（`tool` / `example`）

## 约定

新增业务下拉优先加字典项，勿在前端写死枚举（演示用临时常量除外）。
