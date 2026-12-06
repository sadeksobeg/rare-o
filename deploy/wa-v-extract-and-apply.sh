#!/usr/bin/env bash
# Extract WA-V tarball from cloned src, then run apply-wa-v.sh (dump+build+web only).
set -euo pipefail
SHA=b3913446ce7c151ed0d77a4e47849151336f7480

echo "=== ENV GUARD ==="
if grep -nE 'WA_V_GATE_MOCK_CONNECTED|GATE_MOCK|wa-v-seed-gate' /srv/rareoud/.env.production /srv/rareoud/docker-compose.prod.yml 2>/dev/null; then
  echo "REFUSING: mock/gate flag in prod" >&2
  exit 2
fi
echo env_guard=ok

echo "=== PACK FROM CLONE ==="
cd /tmp/rareoud-wa-v-src
got=$(git rev-parse HEAD)
echo "got=$got expected=$SHA"
[[ "$got" == "$SHA" ]] || { echo "SHA mismatch" >&2; exit 3; }
tar --exclude='.git' --exclude='docs' --exclude='node_modules' --exclude='.next' -czf /tmp/rareoud-wa-v-deploy.tgz .
ls -lh /tmp/rareoud-wa-v-deploy.tgz
gzip -t /tmp/rareoud-wa-v-deploy.tgz

STAMP=$(date +%Y%m%d-%H%M%S)
cp -a /srv/rareoud/.env.production "/tmp/rareoud.env.production.bak.${STAMP}"
tar -xzf /tmp/rareoud-wa-v-deploy.tgz -C /srv/rareoud
cp -a "/tmp/rareoud.env.production.bak.${STAMP}" /srv/rareoud/.env.production
chmod 600 /srv/rareoud/.env.production
printf '%s\n' "$SHA" > /srv/rareoud/DEPLOY_SHA.txt
cp /tmp/apply-wa-v.lf.sh /srv/rareoud/deploy/apply-wa-v.sh
chmod +x /srv/rareoud/deploy/apply-wa-v.sh
test -f /srv/rareoud/lib/whatsapp/messaging/quick-replies.ts
test -f /srv/rareoud/styles/admin-inbox.css
echo "EXTRACT_OK stamp=$STAMP"

echo "=== APPLY (dump + rollback tag + build + web only) ==="
# Log to file; this script IS the apply — call apply-wa-v with SHA
bash /srv/rareoud/deploy/apply-wa-v.sh "$SHA"
