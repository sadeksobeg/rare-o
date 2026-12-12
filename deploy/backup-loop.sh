#!/bin/sh
# Runs inside postgres:16-alpine (has pg_dump). Copies uploads + wa-auth if mounted.
# After every run it writes ${OUT_ROOT}/status.json, which the support console
# reads (Diagnose → Backups): when it ran, whether it worked, the dump size.
# A failed run is recorded and retried in an hour instead of crashing the loop.
set -u
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
OUT_ROOT="${BACKUP_ROOT:-/backups}"

write_status() {
  # $1 = true|false, $2 = dump bytes, $3 = message (no quotes or backslashes)
  printf '{"at":"%s","ok":%s,"dbBytes":%s,"message":"%s"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$1" "$2" "$3" > "${OUT_ROOT}/status.json.tmp" \
    && mv "${OUT_ROOT}/status.json.tmp" "${OUT_ROOT}/status.json"
}

while true; do
  STAMP="$(date -u +%Y-%m-%dT%H-%M-%S)"
  DEST="${OUT_ROOT}/daily-${STAMP}"
  mkdir -p "${DEST}"
  echo "[backup] dumping to ${DEST}/db.dump"
  if pg_dump -Fc -f "${DEST}/db.dump"; then
    ok=true
    msg="ok"
  else
    ok=false
    msg="pg_dump failed"
  fi
  if [ -d /uploads ] && ! cp -a /uploads "${DEST}/uploads"; then
    ok=false
    msg="copying uploads failed"
  fi
  if [ -d /uploads-storage ] && ! cp -a /uploads-storage "${DEST}/uploads-storage"; then
    ok=false
    msg="copying private uploads failed"
  fi
  if [ -d /wa-auth ] && ! cp -a /wa-auth "${DEST}/wa-auth"; then
    ok=false
    msg="copying wa-auth failed"
  fi
  size=$(wc -c < "${DEST}/db.dump" 2>/dev/null || echo 0)
  write_status "$ok" "${size:-0}" "$msg"

  if [ "$ok" != true ]; then
    echo "[backup] FAILED: ${msg} - retrying in 1 hour"
    sleep 3600
    continue
  fi
  echo "[backup] OK ${DEST}"

  # prune: keep newest RETENTION_DAYS daily-* dirs (successful runs only reach here)
  i=0
  # shellcheck disable=SC2012
  for d in $(ls -1dt "${OUT_ROOT}"/daily-* 2>/dev/null || true); do
    i=$((i + 1))
    if [ "$i" -gt "$RETENTION_DAYS" ]; then
      echo "[backup] prune $d"
      rm -rf "$d"
    fi
  done

  sleep 86400
done
