#!/usr/bin/env bash
# 站群站点启动（共用 Next 主壳 @arbin/site-tool-next）
#
# 用法：
#   ./scripts/start-site.sh <tool|all>
#
# 常用：
#   ./scripts/start-site.sh all              # 全部工具
#   ./scripts/start-site.sh humanizer        # 指定工具
#
# 等价 pnpm：
#   pnpm start:sites                         # = all
#   pnpm dev:humanizer                       # 单工具
#
# 工具：humanizer | detector | tone-shift | summarizer | seo-meta
# 端口见 frontend/site-apps/<tool>/site.config.json（默认 3011–3015）
# 需先 ./scripts/start-api.sh；Ctrl+C 停止本脚本拉起的全部进程
#
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUNNER="$ROOT/packages/site-tool-next/scripts/run-site.mjs"

SITES=(humanizer detector tone-shift summarizer seo-meta)

usage() {
  sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'
  exit "${1:-0}"
}

SITE="${1:-}"

if [[ -z "$SITE" || "$SITE" == "-h" || "$SITE" == "--help" ]]; then
  usage 0
fi

# 兼容旧调用：第二参数 web|app|both|all 忽略
if [[ "${2:-}" =~ ^(web|app|both|all)$ ]]; then
  echo "提示：已废弃 web/app 双端；仅启动 Next 主壳（忽略 mode=$2）" >&2
fi

case "$SITE" in
  humanizer|detector|tone-shift|summarizer|seo-meta|all) ;;
  *)
    echo "unknown site: $SITE" >&2
    usage 1
    ;;
esac

port_for() {
  local name="$1"
  local cfg="$ROOT/frontend/site-apps/$name/site.config.json"
  if [[ -f "$cfg" ]] && command -v python3 >/dev/null 2>&1; then
    python3 -c "import json;d=json.load(open('$cfg'));print(d.get('port') or d.get('appPort') or '')" 2>/dev/null || true
  fi
}

default_port() {
  case "$1" in
    humanizer) echo 3011 ;;
    detector) echo 3012 ;;
    tone-shift) echo 3013 ;;
    summarizer) echo 3014 ;;
    seo-meta) echo 3015 ;;
    *) echo 3011 ;;
  esac
}

PIDS=()
cleanup() {
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

start_one() {
  local name="$1"
  local port
  port="$(port_for "$name")"
  if [[ -z "$port" ]]; then
    port="$(default_port "$name")"
  fi
  echo "→ ${name} Next :${port}"
  node "$RUNNER" "$name" "$port" &
  PIDS+=($!)
}

if [[ "$SITE" == "all" ]]; then
  for name in "${SITES[@]}"; do
    start_one "$name"
  done
else
  start_one "$SITE"
fi

echo "已启动 site=${SITE}（Next 主壳）。Ctrl+C 停止。"
wait
