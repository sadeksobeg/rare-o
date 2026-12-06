#!/usr/bin/env bash
# Hourly storefront/returns health probe for production.
# Do NOT install from a laptop — see docs/ops/RETURNS-HOURLY-CRON.md (VPS only).
set -euo pipefail

BASE="${RAREOUD_HEALTH_BASE:-https://rareoud.com}"
LOG_DIR="${RAREOUD_HEALTH_LOG_DIR:-/var/log/rareoud}"
LOG_FILE="${LOG_DIR}/hourly-health.log"
ALERT_FILE="${LOG_DIR}/hourly-health.ALERT"
STAMP="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
mkdir -p "$LOG_DIR"

probe() {
  local path="$1"
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 25 -L "${BASE}${path}" || echo 000)"
  echo "$code"
}

# Prefer explicit product PDP; else discover first /product/<slug> from catalog HTML; else /catalog.
resolve_product_path() {
  if [[ -n "${RAREOUD_HEALTH_PRODUCT_PATH:-}" ]]; then
    echo "$RAREOUD_HEALTH_PRODUCT_PATH"
    return
  fi
  local html slug
  html="$(curl -sS --max-time 25 -L "${BASE}/catalog" 2>/dev/null || true)"
  slug="$(printf '%s' "$html" | grep -oE '/product/[A-Za-z0-9._-]+' | head -n1 || true)"
  if [[ -n "$slug" ]]; then
    echo "$slug"
  else
    echo "/catalog"
  fi
}

fail=0
home="$(probe /)"
product_path="$(resolve_product_path)"
product="$(probe "$product_path")"
returns="$(probe /returns)"
ready="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 http://127.0.0.1:3010/api/ready 2>/dev/null || echo 000)"

# Recent web container 5xx lines (best-effort; never fails the probe alone if docker missing)
web5xx=0
if command -v docker >/dev/null 2>&1; then
  web5xx="$(docker logs --since 65m rare-oud-prod-web-1 2>&1 | grep -Eic ' (5[0-9]{2}) |statusCode.:5[0-9]{2}|HTTP/1.1\" 5[0-9]{2}' || true)"
fi

line="${STAMP} home=${home} product=${product} productPath=${product_path} returns=${returns} ready=${ready} web5xx=${web5xx}"

for code in "$home" "$product" "$returns" "$ready"; do
  case "$code" in
    200|204|301|302|303|307|308) ;;
    *) fail=1 ;;
  esac
done
if [[ "${web5xx}" =~ ^[0-9]+$ ]] && [[ "$web5xx" -gt 20 ]]; then
  fail=1
fi

echo "$line fail=${fail}" >> "$LOG_FILE"

# Keep ~8 days of lines (~192 hourly)
if [[ -f "$LOG_FILE" ]]; then
  tail -n 200 > "${LOG_FILE}.tmp" < "$LOG_FILE" || true
  mv "${LOG_FILE}.tmp" "$LOG_FILE"
fi

if [[ "$fail" -eq 1 ]]; then
  echo "$line" > "$ALERT_FILE"
  # Optional webhook (no PII)
  if [[ -n "${RAREOUD_HEALTH_ALERT_WEBHOOK:-}" ]]; then
    curl -sS -X POST -H 'content-type: application/json' \
      -d "{\"text\":\"rareoud hourly health FAIL: ${line}\"}" \
      "$RAREOUD_HEALTH_ALERT_WEBHOOK" >/dev/null 2>&1 || true
  fi
  exit 1
fi

rm -f "$ALERT_FILE"
exit 0
