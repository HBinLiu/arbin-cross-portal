# ADR 001 — Superpowers 为流程权威

## 状态

已采纳

## 背景

Agent 需要统一的澄清→计划→实现→验收节奏；同时本仓已有可长期引用的产品规格（`docs/specs` / ADR）。若在仓库里再维护一套与插件平行的「全流程说明书」，会与 [obra/superpowers](https://github.com/obra/superpowers) skills 抢话、易漂移。另：Superpowers 默认设计落盘路径与本仓产品 SoT 不同，必须写死以免写错地方。

## 决策

1. **流程权威** = Cursor Superpowers skills（brainstorm → 设计过目 → writing-plans → TDD → review → finish）。不把插件源码 vendor 进仓。
2. **产品真相** = 本仓 `docs/specs/**` 与 `docs/adr/**`。设计批准后落盘此处；**不以** `docs/superpowers/specs` 作为产品 SoT。
3. **操作入口** = 根目录 `AGENTS.md`（Commands、本仓特例、Boundaries）。流程细节跟 skills，不在仓库另写教程。
4. **Cursor Rules 边界**：只钉平台/领域硬约束（如 `platform-invariants.mdc`、site-app）。TDD 节奏由 Superpowers `/test-driven-development` + `AGENTS.md` 约束，**不再**单独维护 `tdd.mdc`。
5. **禁止**再维护与 skills 平行的全流程工件（例如独立 `dev-workflow` 文、alwaysApply 的 workflow/specs-first rule、长期「采用跟踪」plan、复述 TDD 全流程的 rule）。

## 后果

- 日常：跟 skills；改行为先落盘 spec/ADR，再 TDD。
- 流程变更只改本 ADR 与 `AGENTS.md`，不平行加说明书。
- SDD 仍指产品规格方法，不是第二套会话流程。
