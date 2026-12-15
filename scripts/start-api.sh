#!/usr/bin/env bash
# 启动 backend API；模式由根目录 .env 的 APP_ENV 决定（dev|prod）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=scripts/_env.sh
source "$ROOT/scripts/_env.sh"
arbin_init_env "$ROOT"

if [[ ! -x "$ROOT/backend/.venv/bin/uvicorn" ]]; then
  echo "未找到 backend/.venv，请先："
  echo "  cd backend && python3 -m venv .venv && .venv/bin/pip install -e '.[dev]'"
  echo "或按 backend/README.md 安装依赖。"
  exit 1
fi

cd "$ROOT/backend"
export PYTHONPATH=.

UVICORN=(.venv/bin/uvicorn app.main:app --host "$API_HOST" --port "$API_PORT")

if [[ "$APP_ENV" == "prod" ]]; then
  echo "→ backend [prod]  http://${API_HOST}:${API_PORT}"
  exec "${UVICORN[@]}"
else
  echo "→ backend [dev]   http://${API_HOST}:${API_PORT}  (docs: /docs, --reload)"
  exec "${UVICORN[@]}" --reload
fi
