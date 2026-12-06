#!/usr/bin/env bash
# Encrypt a pg_dump for off-site storage without buying a service.
# Requires: openssl
# Owner options (AR): docs/ops/RETURNS-OFFSITE-BACKUP-OPTIONS-AR.md
# Usage:
#   OFFSITE_PASS='...' bash scripts/offsite-backup-encrypt.sh /path/to/file.dump ./out/
set -euo pipefail
SRC="${1:?dump path}"
OUT_DIR="${2:?output dir}"
PASS="${OFFSITE_PASS:?set OFFSITE_PASS}"
[[ -f "$SRC" ]] || { echo "REFUSING: source dump not found: $SRC"; exit 1; }
[[ -n "$PASS" && "$PASS" != "changeme" ]] || { echo "REFUSING weak/empty OFFSITE_PASS"; exit 1; }
mkdir -p "$OUT_DIR"
BASE="$(basename "$SRC")"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="${OUT_DIR}/${BASE}.${STAMP}.enc"
openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -in "$SRC" -out "$DEST" -pass "pass:${PASS}"
BYTES="$(wc -c <"$DEST" | tr -d ' ')"
[[ "$BYTES" -gt 64 ]] || { echo "REFUSING tiny ciphertext"; rm -f "$DEST"; exit 1; }
echo "encrypted=$DEST bytes=$BYTES"
echo "Keep OFFSITE_PASS offline. Do not commit it."
