"""权限码目录（稳定字符串）。角色勾选子集；超管运行时视为全集。"""

from __future__ import annotations

SUPER_ADMIN_ROLE = "super_admin"
SUPER_ADMIN_NAME = "平台超管"

# (code, label, group)
PERMISSION_CATALOG: list[tuple[str, str, str]] = [
    ("admin.manage", "管理账号与角色", "系统"),
    ("dict.manage", "数据字典维护", "系统"),
    ("feature_flag.manage", "功能开关", "系统"),
    ("audit.read", "查看审计日志", "系统"),
    ("site.create", "创建站点", "站点"),
    ("site.update", "更新站点", "站点"),
    ("site.disable", "停用站点", "站点"),
    ("site.enter", "进入站点前台", "站点"),
    ("plan.manage", "套餐与积分包", "交易"),
    ("order.read", "查看订单", "交易"),
    ("order.refund", "退款", "交易"),
    ("credit.adjust", "人工调积分", "交易"),
    ("member.read", "查看会员", "会员"),
    ("member.write", "调整会员状态", "会员"),
    ("cms.access", "CMS 深链", "内容"),
    ("analytics.read", "经营数据只读", "经营"),
]

# 非超管种子角色默认权限
SEED_ROLE_PERMISSIONS: dict[str, set[str]] = {
    "site_ops": {
        "site.update",
        "plan.manage",
        "member.read",
        "member.write",
        "order.read",
        "cms.access",
        "analytics.read",
        "feature_flag.manage",
    },
    "finance_ro": {
        "member.read",
        "order.read",
        "analytics.read",
        "audit.read",
    },
}

SEED_ROLE_META: dict[str, tuple[str, str]] = {
    "site_ops": ("站点运营", "授权站内运营"),
    "finance_ro": ("财务只读", "订单与经营只读"),
}


def all_permission_codes() -> set[str]:
    return {code for code, _, _ in PERMISSION_CATALOG}


def permission_groups() -> list[dict]:
    """[{ group, permissions: [{code, label}] }] 保持目录顺序。"""
    order: list[str] = []
    buckets: dict[str, list[dict[str, str]]] = {}
    for code, label, group in PERMISSION_CATALOG:
        if group not in buckets:
            buckets[group] = []
            order.append(group)
        buckets[group].append({"code": code, "label": label})
    return [{"group": g, "permissions": buckets[g]} for g in order]
