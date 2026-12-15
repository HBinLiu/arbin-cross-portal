#!/usr/bin/env bash
# 启动管理后台；模式由根目录 .env 的 APP_ENV 决定（dev|prod）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=scripts/_env.sh
source "$ROOT/scripts/_env.sh"
arbin_init_env "$ROOT"

if [[ ! -d "$ROOT/node_modules" ]] || [[ ! -d "$ROOT/frontend/admin/node_modules" && ! -d "$ROOT/node_modules/@umijs/max" ]]; then
  echo "依赖可能未安装，执行 pnpm install ..."
  (cd "$ROOT" && pnpm install)
fi

cd "$ROOT/frontend/admin"
export PORT="$ADMIN_PORT"

if [[ "$APP_ENV" == "prod" ]]; then
  echo "→ admin [prod]  构建静态产物后监听 :${ADMIN_PORT}"
  pnpm exec max build
  # 临时本地预览；正式部署请用 Nginx 托管 dist/
  exec pnpm exec max preview --port "$ADMIN_PORT"
else
  echo "→ admin [dev]   http://127.0.0.1:${ADMIN_PORT}  （代理 /api → :${API_PORT}）"
  exec pnpm exec max dev
fi
