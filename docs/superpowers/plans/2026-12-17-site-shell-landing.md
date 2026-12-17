# 工具站壳 + 故事落地 + 账号中心 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在共用 Next 主壳上实现故事落地、独立工具页、顶栏登录/头像下拉与精简账号中心；humanizer 打样通过规格验收。

**Architecture:** 后端补齐站点会员 `me` 与订单列表；commerce-sdk 暴露方法；`site-tool-ui` 提供壳组件（顶栏、下拉、落地、账号侧栏）并瘦身 `ToolWorkbench`；`site-tool-next` 用 App Router 分路由，全局 resolve 站点后注入 brand/`site_id`。

**Tech Stack:** FastAPI + pytest；`@arbin/commerce-sdk`；Next 15 App Router；`@arbin/site-tool-ui`（React + shadcn + Tailwind）；locale 沿用 `arbin_locale`。

## Global Constraints

- 产品规格：`docs/specs/sites/site-shell.md`；设计稿：`docs/superpowers/specs/2026-12-17-site-shell-landing-design.md`
- 可信 `site_id`（会话或 Host resolve）；禁止只信客户端 body
- 工具站禁止 Ant Design；只用 shadcn/Tailwind
- 账号 MVP 仅：资料 / 积分 / 订单 / 退出；不做历史、发票、优惠券、消息、API
- 故事文案中英同等；不承诺检测绕过；无自动续费文案对齐平台不变量
- 品牌主题仍来自 `con_site_brands` + resolve
- TDD：后端行为先红后绿；声称完成前跑相关 pytest

---

## 文件结构（锁定）

| 路径 | 职责 |
|---|---|
| `backend/app/api/commerce.py` | 新增 `GET .../me`、`GET .../orders` |
| `backend/tests/test_site_member_me_orders.py` | 上述 API 测试 |
| `packages/commerce-sdk/src/index.ts` | `me()`、`listOrders()` |
| `packages/site-tool-ui/src/shell/*` | 顶栏、下拉、落地、账号壳、登录表单、站点上下文类型 |
| `packages/site-tool-ui/src/ToolWorkbench.tsx` | 去掉页内登录/语言；未登录 Run → 回调 |
| `packages/site-tool-ui/src/locale.ts` | 壳用文案键 |
| `packages/site-tool-ui/src/index.ts` | 导出新组件 |
| `packages/site-tool-next/app/(site)/layout.tsx` | resolve + Header + children |
| `packages/site-tool-next/app/(site)/page.tsx` | 落地 |
| `packages/site-tool-next/app/(site)/tool/page.tsx` | 工具 |
| `packages/site-tool-next/app/(site)/login/page.tsx` | 登录 |
| `packages/site-tool-next/app/(site)/account/**` | 账号三页 |
| `packages/site-tool-next/app/page.tsx` | 删除或改为重定向组（由 `(site)` 承接 `/`） |

---

### Task 1: 站点会员 me + 订单列表 API

**Files:**
- Modify: `backend/app/api/commerce.py`
- Create: `backend/tests/test_site_member_me_orders.py`

**Interfaces:**
- Produces:
  - `GET /api/v1/sites/{site_id}/me` → `{ id, email, site_id }`（需登录；`user.site_id` 必须等于路径 `site_id`）
  - `GET /api/v1/sites/{site_id}/orders` → `{ items: [{ id, sku_type, sku_id, amount_cents, currency, status, created_at }] }`，仅当前用户、当前站；按 `created_at` 降序

- [ ] **Step 1: 写失败测试**

```python
# backend/tests/test_site_member_me_orders.py
def _admin_headers(client):
    r = client.post("/api/v1/admin/login", json={"email": "admin@example.com", "password": "change-me-now"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_me_returns_email_for_site_user(client):
    headers = _admin_headers(client)
    site = client.post("/api/v1/admin/sites", json={"slug": "me-site", "name": "Me"}, headers=headers)
    assert site.status_code == 200
    site_id = site.json()["id"]
    reg = client.post(
        f"/api/v1/sites/{site_id}/auth/register",
        json={"email": "member@example.com", "password": "secret12"},
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    me = client.get(
        f"/api/v1/sites/{site_id}/me",
        headers={"Authorization": f"Bearer {token}", "X-Site-Id": site_id},
    )
    assert me.status_code == 200
    body = me.json()
    assert body["email"] == "member@example.com"
    assert body["site_id"] == site_id


def test_list_orders_only_own_on_site(client):
    headers = _admin_headers(client)
    site = client.post("/api/v1/admin/sites", json={"slug": "ord-site", "name": "Ord"}, headers=headers)
    site_id = site.json()["id"]
    pack = client.post(
        f"/api/v1/admin/sites/{site_id}/credit-packs",
        json={"name": "P", "credits": 100, "price_cents": 99},
        headers=headers,
    )
    assert pack.status_code == 200
    pack_id = pack.json()["id"]
    reg = client.post(
        f"/api/v1/sites/{site_id}/auth/register",
        json={"email": "buyer@example.com", "password": "secret12"},
    )
    token = reg.json()["access_token"]
    uh = {"Authorization": f"Bearer {token}", "X-Site-Id": site_id}
    order = client.post(
        f"/api/v1/sites/{site_id}/orders",
        json={"sku_type": "credit_pack", "sku_id": pack_id},
        headers=uh,
    )
    assert order.status_code == 200
    listed = client.get(f"/api/v1/sites/{site_id}/orders", headers=uh)
    assert listed.status_code == 200
    items = listed.json()["items"]
    assert len(items) >= 1
    assert items[0]["id"] == order.json()["order_id"]
    assert items[0]["sku_type"] == "credit_pack"
```

（若 admin 创建 credit-pack 路径与仓库不一致，先 `rg credit-packs backend/app/api` 对齐现有路径后再写断言。）

- [ ] **Step 2: 跑测试确认失败**

Run: `cd backend && PYTHONPATH=. .venv/bin/pytest -q tests/test_site_member_me_orders.py`

Expected: FAIL（404 或路由不存在）

- [ ] **Step 3: 最小实现**

在 `commerce.py` 增加：

```python
@router.get("/sites/{site_id}/me")
def my_profile(
    site_id: str,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    return {"id": user.id, "email": user.email, "site_id": user.site_id}


@router.get("/sites/{site_id}/orders")
def list_my_orders(
    site_id: str,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    rows = (
        db.query(Order)
        .filter(Order.site_id == site_id, Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": o.id,
                "sku_type": o.sku_type,
                "sku_id": o.sku_id,
                "amount_cents": o.amount_cents,
                "currency": o.currency,
                "status": o.status,
                "created_at": o.created_at.isoformat() if o.created_at else None,
            }
            for o in rows
        ]
    }
```

- [ ] **Step 4: 跑测试确认通过**

Run: `cd backend && PYTHONPATH=. .venv/bin/pytest -q tests/test_site_member_me_orders.py`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/commerce.py backend/tests/test_site_member_me_orders.py
git commit -m "feat(api): site member me and order list for account shell"
```

---

### Task 2: commerce-sdk 增加 me / listOrders

**Files:**
- Modify: `packages/commerce-sdk/src/index.ts`

**Interfaces:**
- Consumes: Task 1 的两个 GET
- Produces: `createCommerceClient(...).me()`、`.listOrders()`

- [ ] **Step 1: 扩展客户端**

在 `createCommerceClient` 返回对象中增加：

```typescript
me() {
  return request<{ id: string; email: string; site_id: string }>(
    opts,
    `/api/v1/sites/${opts.siteId}/me`,
  );
},
listOrders() {
  return request<{
    items: Array<{
      id: string;
      sku_type: string;
      sku_id: string;
      amount_cents: number;
      currency: string;
      status: string;
      created_at: string | null;
    }>;
  }>(opts, `/api/v1/sites/${opts.siteId}/orders`);
},
```

- [ ] **Step 2: 类型检查**

Run: `pnpm exec tsc -p packages/commerce-sdk --noEmit`（若包无独立 tsconfig，用仓库现有方式检查）

Expected: 无错误

- [ ] **Step 3: Commit**

```bash
git add packages/commerce-sdk/src/index.ts
git commit -m "feat(commerce-sdk): me and listOrders for site shell"
```

---

### Task 3: 壳文案 + 纯函数（登录 next）

**Files:**
- Modify: `packages/site-tool-ui/src/locale.ts`
- Create: `packages/site-tool-ui/src/shell/auth.ts`
- Create: `packages/site-tool-ui/src/shell/auth.test.ts`（若无 vitest：本 Task 改为「手动断言脚本」或在 `packages/site-tool-ui` 加最小 vitest；优先加 vitest）

**Interfaces:**
- Produces: `buildLoginHref(nextPath: string): string` → `` `/login?next=${encodeURIComponent(nextPath)}` ``
- Produces: UI 键：`pricing`, `getCredits`, `orders`, `logout`, `profile`, `tryIt`, 落地段标题等（中英）

- [ ] **Step 1: 实现 `buildLoginHref` + 失败测试（vitest）**

```typescript
// packages/site-tool-ui/src/shell/auth.ts
export function buildLoginHref(nextPath: string): string {
  const next = nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
  return `/login?next=${encodeURIComponent(next)}`;
}
```

```typescript
// packages/site-tool-ui/src/shell/auth.test.ts
import { describe, it, expect } from "vitest";
import { buildLoginHref } from "./auth";

describe("buildLoginHref", () => {
  it("encodes next path", () => {
    expect(buildLoginHref("/account/orders")).toBe(
      "/login?next=%2Faccount%2Forders",
    );
  });
});
```

在 `packages/site-tool-ui/package.json` 增加 `"test": "vitest run"` 与 devDependency `vitest`（若尚未有）。

- [ ] **Step 2: 跑测试**

Run: `pnpm --filter @arbin/site-tool-ui test`

Expected: PASS

- [ ] **Step 3: 扩展 `UI` 中英键（壳与落地最少集）**

在 `locale.ts` 的 `UI` 增加：`pricing`, `getCredits`, `orders`, `logout`, `profile`, `tryIt`, `heroSupport`, `painTitle`, `howTitle`, `trustTitle` 等（值中英齐全；humanizer 专用长文可放 `shell/landingCopy.ts`）。

- [ ] **Step 4: Commit**

```bash
git add packages/site-tool-ui
git commit -m "feat(site-tool-ui): shell auth helper and locale keys"
```

---

### Task 4: SiteHeader + AccountMenu

**Files:**
- Create: `packages/site-tool-ui/src/shell/SiteHeader.tsx`
- Create: `packages/site-tool-ui/src/shell/AccountMenu.tsx`
- Modify: `packages/site-tool-ui/src/index.ts`
- 如需：`pnpm dlx shadcn@latest add dropdown-menu -c packages/site-tool-next`（组件落到 `site-tool-ui/src/components/ui`）

**Interfaces:**
- Consumes: `Locale`, `t`, `UI`, `buildLoginHref`
- Produces: `<SiteHeader brandName locale onLocale token balance email onLogout />`

- [ ] **Step 1: 实现顶栏**

左品牌链 `/`；中 `Home(/)` · `Tool(/tool)` · `Pricing(/account/credits)`；右语言切换；无 token 显示登录链到 `/login`；有 token 渲染 `AccountMenu`。

- [ ] **Step 2: 实现下拉**

展示 email、积分、`获取积分`→`/account/credits`、账号→`/account`、订单→`/account/orders`、退出。

- [ ] **Step 3: 导出**

```typescript
export { SiteHeader } from "./shell/SiteHeader";
export { AccountMenu } from "./shell/AccountMenu";
export { buildLoginHref } from "./shell/auth";
```

- [ ] **Step 4: Commit**

```bash
git add packages/site-tool-ui packages/site-tool-next/components.json
git commit -m "feat(site-tool-ui): SiteHeader and AccountMenu"
```

---

### Task 5: LandingPage（故事落地）

**Files:**
- Create: `packages/site-tool-ui/src/shell/LandingPage.tsx`
- Create: `packages/site-tool-ui/src/shell/landingCopy.ts`（humanizer 中英段落；其它 tool 可回退通用文案）

**Interfaces:**
- Props: `{ config: SiteToolConfig; locale: Locale }`
- CTA → `/tool`；英雄区无工具表单

- [ ] **Step 1: 实现五段落地**

英雄（品牌 + 承诺 + 支撑 + Try it）→ 痛点 3 条 → 怎么用 3 步 → 信任（积分/按站账号/无自动续费）→ 再次 CTA。

- [ ] **Step 2: 导出并 Commit**

```bash
git add packages/site-tool-ui/src/shell
git commit -m "feat(site-tool-ui): bilingual story LandingPage"
```

---

### Task 6: 瘦身 ToolWorkbench

**Files:**
- Modify: `packages/site-tool-ui/src/ToolWorkbench.tsx`

**Interfaces:**
- Props 增加可选：`onRequireAuth?: () => void`（默认 `() => { window.location.href = buildLoginHref('/tool') }`）
- 删除页内 email/password 表单与语言切换 UI；保留输入/输出/Run

- [ ] **Step 1: 去掉页内登录与语言条**

未登录点 Run 时调用 `onRequireAuth()`，不在页内 `login()`。

- [ ] **Step 2: 本地肉眼确认**（实现阶段用 humanizer `pnpm` 启站）

Expected: 工具页无登录表单

- [ ] **Step 3: Commit**

```bash
git add packages/site-tool-ui/src/ToolWorkbench.tsx
git commit -m "refactor(site-tool-ui): remove inline auth from ToolWorkbench"
```

---

### Task 7: LoginForm + 账号壳页面组件

**Files:**
- Create: `packages/site-tool-ui/src/shell/LoginForm.tsx`
- Create: `packages/site-tool-ui/src/shell/AccountShell.tsx`
- Create: `packages/site-tool-ui/src/shell/AccountProfile.tsx`
- Create: `packages/site-tool-ui/src/shell/AccountCredits.tsx`
- Create: `packages/site-tool-ui/src/shell/AccountOrders.tsx`

**Interfaces:**
- `LoginForm`: 使用 `client.login` / `register`（保持现「新邮箱自动注册」行为若已有，否则 login 失败再 register）；成功后 `localStorage.setItem('arbin_site_token', ...)` 并 `router`/`location` 到 `next`（默认 `/tool`）
- `AccountShell`: 左侧三链 + children；无 token 时跳转 `buildLoginHref(currentPath)`

- [ ] **Step 1: 实现登录表单与账号三页**

Credits 页：展示 `wallet().balance`；列出 `catalog().credit_packs` / `plans`；Fake：`createOrder` + `simulateFakePay` 后刷新余额。  
Orders 页：`listOrders()` 表格/列表。  
Profile 页：`me().email` + 退出。

- [ ] **Step 2: 导出**

- [ ] **Step 3: Commit**

```bash
git add packages/site-tool-ui/src/shell packages/site-tool-ui/src/index.ts
git commit -m "feat(site-tool-ui): login and account shell pages"
```

---

### Task 8: site-tool-next 路由接线

**Files:**
- Modify: `packages/site-tool-next/app/layout.tsx`（仅 html/body/fonts）
- Create: `packages/site-tool-next/app/(site)/layout.tsx`（resolve site、token/locale state、SiteHeader、主题 CSS 变量）
- Create: `packages/site-tool-next/app/(site)/page.tsx` → `<LandingPage />`
- Create: `packages/site-tool-next/app/(site)/tool/page.tsx` → `<ToolWorkbench />`
- Create: `packages/site-tool-next/app/(site)/login/page.tsx`
- Create: `packages/site-tool-next/app/(site)/account/layout.tsx` + `page.tsx` + `credits/page.tsx` + `orders/page.tsx`
- Delete or replace: 旧 `packages/site-tool-next/app/page.tsx`（避免与 `(site)/page.tsx` 冲突——只保留一组 `/`）

**Interfaces:**
- resolve 逻辑从旧 `page.tsx` 挪到 `(site)/layout.tsx`（Host → slug 回退不变）
- `mergeConfig` 可抽到 `packages/site-tool-ui/src/shell/mergeConfig.ts` 或留在 next 包内 shared 文件

- [ ] **Step 1: 建 `(site)` 路由组并迁移 resolve**

- [ ] **Step 2: 本地启动 humanizer**

Run: `./scripts/start-site.sh humanizer`（或仓库文档等价命令）

手动验收对照 `docs/specs/sites/site-shell.md` Acceptance 1–3。

- [ ] **Step 3: 跑后端相关测试**

Run: `cd backend && PYTHONPATH=. .venv/bin/pytest -q tests/test_site_member_me_orders.py tests/test_site_isolation.py`

Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add packages/site-tool-next packages/site-tool-ui
git commit -m "feat(site-tool-next): shell routes for landing tool login account"
```

---

### Task 9: 文档对齐 + 规则一句

**Files:**
- Modify: `.cursor/rules/site-frontend.mdc`（补充路由约定一行：落地 `/`、工具 `/tool`、账号 `/account*`）
- 确认 `docs/specs/sites/site-shell.md` 与实现一致（若 Pricing 链有变，改规格一句）

- [ ] **Step 1: 更新 site-frontend 规则**

- [ ] **Step 2: Commit**

```bash
git add .cursor/rules/site-frontend.mdc docs/specs/sites/site-shell.md
git commit -m "docs: align site-frontend rule with site shell routes"
```

---

## Spec coverage（自检）

| 规格项 | Task |
|---|---|
| `/` 故事落地中英 | 5, 8 |
| `/tool` 无页内登录 | 6, 8 |
| `/login?next=` | 3, 7, 8 |
| `/account` 三页 + 鉴权 | 1, 2, 7, 8 |
| 顶栏 + 下拉 MVP=A | 4, 8 |
| brand resolve 主题 | 8 |
| 非目标未做 | 全任务不引入 |

## Placeholder scan

无 TBD；admin credit-pack 路径实现时以仓库现有 API 为准。

---
