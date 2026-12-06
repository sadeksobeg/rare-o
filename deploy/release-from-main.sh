#!/usr/bin/env bash
# Clone origin/main tip → sync /srv/rareoud → apply-web-release.
# Refuses dirty trees and SHA drift. Never touches the WhatsApp worker.
# Usage on VPS: bash deploy/release-from-main.sh
set -euo pipefail
HOST_DIR="${RO_HOST_DIR:-/srv/rareoud}"
SRC="${RO_SRC:-/tmp/rareoud-main-src}"
REPO_URL="${RO_REPO_URL:-https://github.com/sadeksobeg/rare-o.git}"

rm -rf "$SRC"
git clone --depth 1 --branch main "$REPO_URL" "$SRC"
SHA="$(git -C "$SRC" rev-parse HEAD)"
echo "main_tip=$SHA"

# Refuse unexpected dirty marker left by hand edits
if [[ -f "$HOST_DIR/.RO_DIRTY_TREE" ]]; then
  echo "REFUSING: $HOST_DIR/.RO_DIRTY_TREE present — clean hand edits first"
  exit 7
fi

cp -a "$HOST_DIR/.env.production" /tmp/rareoud-env.production.bak
rsync -a \
  --exclude '.env.production' \
  --exclude '.env' \
  --exclude '.wa-auth/' \
  --exclude 'backups/' \
  --exclude 'public/uploads/' \
  --exclude 'node_modules/' \
  --exclude '.next/' \
  --exclude '.git/' \
  --exclude '.claude/' \
  "$SRC"/ "$HOST_DIR"/
cp -a /tmp/rareoud-env.production.bak "$HOST_DIR/.env.production"
echo "$SHA" > /tmp/rareoud-expected-main-sha.txt
chmod +x "$HOST_DIR/deploy/apply-web-release.sh" "$HOST_DIR/deploy/release-from-main.sh" || true
bash "$HOST_DIR/deploy/apply-web-release.sh" "$SHA"

# Post-condition: DEPLOY_SHA must equal main tip we just released
LIVE="$(cat "$HOST_DIR/DEPLOY_SHA.txt")"
[[ "$LIVE" == "$SHA" ]] || { echo "REFUSING post-check DEPLOY_SHA=$LIVE want=$SHA"; exit 8; }
HEALTH="$(curl -fsS https://rareoud.com/api/health)"
echo "$HEALTH" | grep -q "\"sha\":\"${SHA:0:7}\"" || echo "$HEALTH" | grep -q "$SHA" || {
  # health embeds short sha
  SHORT="${SHA:0:7}"
  echo "$HEALTH" | grep -q "$SHORT" || { echo "REFUSING health sha mismatch: $HEALTH"; exit 9; }
}
rm -rf "$SRC"
echo "RELEASE_OK sha=$SHA"
