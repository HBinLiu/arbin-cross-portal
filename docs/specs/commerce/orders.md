# 规格 — 订单与履约

## 背景

订单类型为 `subscription` 或 `credit_pack`；平台统一商户；一期使用 FakeProvider。

## 不变量

- 每笔订单必须有 `site_id`
- 支付回调/履约对 `payment_id` / `provider_ref` 幂等
- 履约与具体 PSP SDK 解耦，只依赖 `PaymentProvider` 接口

## 主流程

1. `createOrder` → `pending_payment`
2. 渠道支付 → webhook / 模拟支付 → `paid` → 履约 → `fulfilled`
3. 同一 `provider_ref` 重放不会重复发放权益

## 验收

- 自动化测试覆盖 Fake webhook 履约幂等
