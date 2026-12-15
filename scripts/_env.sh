#!/usr/bin/env bash
# 供 start-*.sh source：加载根目录 .env，解析 APP_ENV（dev|prod）
# shellcheck disable=SC2034

_arbin_load_dotenv() {
  local file="$1"
  [[ -f "$file" ]] || return 0
  local line key val
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%%$'\r'}"
    [[ -z "${line//[[:space:]]/}" || "$line" =~ ^[[:space:]]*# ]] && continue
    if [[ "$line" =~ ^([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
      key="${BASH_REMATCH[1]}"
      val="${BASH_REMATCH[2]}"
      if [[ "$val" =~ ^\"(.*)\"$ ]]; then
        val="${BASH_REMATCH[1]}"
      elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
        val="${BASH_REMATCH[1]}"
      fi
      # 已在环境中的变量优先，不被 .env 覆盖
      if [[ -z "${!key+x}" ]]; then
        export "$key=$val"
      fi
    fi
  done < "$file"
}

_arbin_normalize_app_env() {
  local raw="${APP_ENV:-${NODE_ENV:-dev}}"
  case "$(echo "$raw" | tr '[:upper:]' '[:lower:]')" in
    prod|production) APP_ENV=prod ;;
    dev|development|*) APP_ENV=dev ;;
  esac
  export APP_ENV
}

arbin_init_env() {
  local root="$1"
  _arbin_load_dotenv "$root/.env"
  _arbin_normalize_app_env

  API_HOST="${CONTROL_API_HOST:-127.0.0.1}"
  API_PORT="${API_PORT:-8000}"
  ADMIN_PORT="${ADMIN_PORT:-8001}"
  export API_HOST API_PORT ADMIN_PORT
}
