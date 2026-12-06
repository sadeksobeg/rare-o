#!/usr/bin/env bash
set -euo pipefail

KEEP_TAG=rare-oud-web:pre-w2-20261111-083245
KEEP_DUMP=/var/lib/rareoud/backups/rareoud-pre-w2-20261111-083245.dump
# Prefer the verified dump from the successful path if 083245 dump missing
if [ ! -f "$KEEP_DUMP" ]; then
  KEEP_DUMP=/var/lib/rareoud/backups/rareoud-pre-w2-20261111-082943.dump
fi

echo "=== DISK BEFORE ==="
df -h / | sed -n '1,2p'
docker system df

echo "=== KEEP CHECK ==="
docker image inspect "$KEEP_TAG" >/dev/null
ls -lh "$KEEP_DUMP"
echo "keep_tag=$KEEP_TAG"
echo "keep_dump=$KEEP_DUMP"

echo "=== CONFIRM SCHEMA ON VPS ==="
grep -A3 'generator client' /srv/rareoud/prisma/schema.prisma
echo "---"
# Ensure binaryTargets present (no redeploy)
grep -q 'debian-openssl-3.0.x' /srv/rareoud/prisma/schema.prisma
printf '%s\n' '50bb9d2be089cfbe8c07308f941ce93d6850f963' > /srv/rareoud/DEPLOY_SHA.txt
echo "DEPLOY_SHA=$(cat /srv/rareoud/DEPLOY_SHA.txt)"

echo "=== PRUNE dangling images + build cache (keep tagged rollback) ==="
# Remove dangling (<none>) images only
docker image prune -f
# Prune build cache; does not remove tagged images
docker builder prune -af

echo "=== IMAGES AFTER (must still list pre-w2-20261111-083245 + prod) ==="
docker images rare-oud-web --format '{{.Tag}} {{.ID}} {{.Size}} {{.CreatedSince}}'

echo "=== DUMPS STILL PRESENT ==="
ls -lh /var/lib/rareoud/backups/rareoud-pre-w2-*.dump

echo "=== DISK AFTER ==="
df -h / | sed -n '1,2p'
docker system df

echo "=== CONTAINERS STILL UP (no redeploy) ==="
docker compose -p rare-oud-prod -f /srv/rareoud/docker-compose.prod.yml --env-file /srv/rareoud/.env.production ps
curl -fsS http://127.0.0.1:3010/api/ready; echo
echo "=== PRUNE OK ==="
