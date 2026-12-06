#!/usr/bin/env bash
# WA-W2 safe deploy — run on VPS after tarball is in /tmp/rareoud-w2-deploy.tgz
set -euo pipefail
cd /srv/rareoud

SHA="${1:-9c5dd6ade9aa40b1a11f8f73c6da34e829e27607}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DUMP="/var/lib/rareoud/backups/rareoud-pre-w2-${STAMP}.dump"
ROLLBACK_TAG="rare-oud-web:pre-w2-${STAMP}"

echo "=== DISK ==="
df -h / | sed -n '1,2p'

echo "=== KILL SWITCHES (must stay false) ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production || true

echo "=== PG_DUMP ==="
mkdir -p /var/lib/rareoud/backups
# Prefer compose postgres
set +e
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  pg_dump -U "${POSTGRES_USER:-rareoud}" -d "${POSTGRES_DB:-rareoud}" -Fc > "$DUMP"
DUMP_RC=$?
set -e
if [[ "$DUMP_RC" != "0" || ! -s "$DUMP" ]]; then
  echo "compose pg_dump failed; trying DATABASE_URL from web env" >&2
  DBURL="$(docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web printenv DATABASE_URL | tr -d '\r')"
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
    bash -lc "pg_dump --format=custom --file=/tmp/w2.dump \"\$DATABASE_URL\"" || true
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production cp web:/tmp/w2.dump "$DUMP" || true
fi
ls -lh "$DUMP"
file "$DUMP" || true

echo "=== ROLLBACK IMAGE TAG ==="
docker tag rare-oud-web:prod "$ROLLBACK_TAG" || docker images | head -20
echo "rollback_tag=$ROLLBACK_TAG"

echo "=== EXTRACT CODE (preserve .env.production) ==="
cp -a .env.production "/tmp/rareoud.env.production.bak.${STAMP}"
tar -xzf /tmp/rareoud-w2-deploy.tgz -C /srv/rareoud
cp -a "/tmp/rareoud.env.production.bak.${STAMP}" .env.production
chmod 600 .env.production
echo "$SHA" > DEPLOY_SHA.txt
test -f prisma/migrations/20261111100000_wa_w2_inbox_actions_media/migration.sql
echo "migration file present"

echo "=== BUILD (ffmpeg layer; host network) ==="
ok=0
for attempt in 1 2 3; do
  echo "[build] attempt ${attempt}"
  if docker build --network=host -t rare-oud-web:prod \
    --build-arg NEXT_PUBLIC_SITE_URL=https://rareoud.com \
    --build-arg SITE_URL=https://rareoud.com \
    --build-arg SECURITY_EMAIL=security@rareoud.com \
    -f Dockerfile .; then
    ok=1
    break
  fi
  sleep 10
done
[[ "$ok" == "1" ]] || { echo "build failed" >&2; exit 1; }

echo "=== UP web + worker ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
sleep 10
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== MIGRATE (additive only) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  npx prisma migrate deploy

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login
curl -sS -o /dev/null -w "sse=%{http_code}\n" https://rareoud.com/api/admin/inbox/events || true

echo "=== FLAGS IN RUNNING PROCESSES ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production || true
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED 2>/dev/null || true
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED 2>/dev/null || true
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  ffmpeg -version 2>&1 | head -1 || echo "WARN: ffmpeg missing in worker image"

echo "=== DONE WA-W2 ==="
echo "dump=$DUMP"
echo "rollback=$ROLLBACK_TAG"
echo "sha=$SHA"
