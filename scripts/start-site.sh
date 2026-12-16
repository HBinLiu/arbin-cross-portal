#!/usr/bin/env bash
# 站群站点启动（Astro 公开壳 web / Next 工具台 app）
#
# 用法：
#   ./scripts/start-site.sh <site|all> [web|app|both|all]
#   第二参数省略且第一参数为 all 时，等同 all both（全部 web + app）
#
# 常用：
#   ./scripts/start-site.sh all                     # 全部工具台 + 全部公开壳
#   ./scripts/start-site.sh all all                 # 同上
#   ./scripts/start-site.sh all both                # 同上
#   ./scripts/start-site.sh all app                 # 一次启动全部工具台
#   ./scripts/start-site.sh all web                 # 一次启动全部公开壳
#   ./scripts/start-site.sh humanizer both          # 指定站：web + app
#   ./scripts/start-site.sh humanizer app           # 指定站：仅工具台
#   ./scripts/start-site.sh detector web            # 指定站：仅公开壳
#
# 等价 pnpm：
#   pnpm start:sites                                # = all（全部 web + app）
#   pnpm start:site-apps                            # = all app
#   pnpm start:site-webs                            # = all web
#
# 站点：humanizer | detector | tone-shift | summarizer | seo-meta
# 端口 app 3011–3015 / web 4311–4315；需先 ./scripts/start-api.sh
# Ctrl+C 停止本脚本拉起的全部进程
#
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

SITES=(humanizer detector tone-shift summarizer seo-meta)

usage() {
  sed -n '2,26p' "$0" | sed 's/^# \?//'
  exit "${1:-0}"
}

SITE="${1:-}"
MODE="${2:-}"

if [[ -z "$SITE" || "$SITE" == "-h" || "$SITE" == "--help" ]]; then
  usage 0
fi

# ./scripts/start-site.sh all  → 全部 web + app
if [[ "$SITE" == "all" && -z "$MODE" ]]; then
  MODE="both"
fi

if [[ -z "$MODE" ]]; then
  echo "缺少 mode：web | app | both | all" >&2
  usage 1
fi

# all 作为 mode 时 = both（全部 web + app）
if [[ "$MODE" == "all" ]]; then
  MODE="both"
fi

case "$SITE" in
  humanizer|detector|tone-shift|summarizer|seo-meta|all) ;;
  *)
    echo "unknown site: $SITE" >&2
    usage 1
    ;;
esac

case "$MODE" in
  web|app|both) ;;
  *)
    echo "unknown mode: $MODE (use web|app|both|all)" >&2
    usage 1
    ;;
esac

PIDS=()
cleanup() {
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

start_one() {
  local name="$1"
  if [[ "$MODE" == "web" || "$MODE" == "both" ]]; then
    echo "→ ${name} web"
    pnpm --dir "$ROOT" --filter "@arbin/sites-${name}-web" dev &
    PIDS+=($!)
  fi
  if [[ "$MODE" == "app" || "$MODE" == "both" ]]; then
    echo "→ ${name} app"
    pnpm --dir "$ROOT" --filter "@arbin/sites-${name}-app" dev &
    PIDS+=($!)
  fi
}

if [[ "$SITE" == "all" ]]; then
  for name in "${SITES[@]}"; do
    start_one "$name"
  done
else
  start_one "$SITE"
fi

echo "已启动 site=${SITE} mode=${MODE}。Ctrl+C 停止。"
wait
