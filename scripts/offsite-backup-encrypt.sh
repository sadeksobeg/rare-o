#!/usr/bin/env bash
# Encrypt a pg_dump for off-site storage without buying a service.
# Requires: openssl
# Usage:
#   OFFSITE_PASS='...' bash scripts/offsite-backup-encrypt.sh /path/to/file.dump ./out/
set -euo pipefail
SRC="${1:?dump path}"
OUT_DIR="${2:?output dir}"
PASS="${OFFSITE_PASS:?set OFFSITE_PASS}"
mkdir -p "$OUT_DIR"
BASE="$(basename "$SRC")"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="${OUT_DIR}/${BASE}.${STAMP}.enc"
openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -in "$SRC" -out "$DEST" -pass "pass:${PASS}"
echo "encrypted=$DEST"
echo "Keep OFFSITE_PASS offline. Do not commit it."
