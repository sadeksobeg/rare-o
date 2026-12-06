#!/usr/bin/env bash
set -euo pipefail
cd /srv/rareoud
STAMP=$(date +%Y%m%d-%H%M%S)
DUMP=/var/lib/rareoud/backups/rareoud-pre-w2-${STAMP}.dump
ROLLBACK=rare-oud-web:pre-w2-${STAMP}
SHA=9c5dd6ade9aa40b1a11f8f73c6da34e829e27607

echo "=== DISK ==="
df -h / | sed -n '1,2p'

echo "=== FLAGS ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production

echo "=== PG_DUMP ==="
mkdir -p /var/lib/rareoud/backups
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  pg_dump -U rareoud -d rareoud -Fc > "$DUMP"
ls -lh "$DUMP"
file "$DUMP"

echo "=== ROLLBACK TAG ==="
docker tag rare-oud-web:prod "$ROLLBACK"
echo "rollback=$ROLLBACK"

echo "=== EXTRACT ==="
cp -a .env.production /tmp/rareoud.env.production.bak.$STAMP
gzip -t /tmp/rareoud-w2-deploy.tgz
tar -xzf /tmp/rareoud-w2-deploy.tgz -C /srv/rareoud
cp -a /tmp/rareoud.env.production.bak.$STAMP .env.production
chmod 600 .env.production
echo "$SHA" > DEPLOY_SHA.txt
test -f prisma/migrations/20261111100000_wa_w2_inbox_actions_media/migration.sql
test -f lib/whatsapp/messaging/voice-convert.ts
grep -n ffmpeg Dockerfile | head -3
echo EXTRACT_OK

echo "=== BUILD ==="
ok=0
for attempt in 1 2 3; do
  echo "[build] attempt $attempt"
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
[ "$ok" = 1 ] || { echo BUILD_FAILED; exit 1; }

echo "=== UP ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
sleep 12
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== MIGRATE ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  npx prisma migrate deploy

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login

echo "=== RUNTIME FLAGS ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  ffmpeg -version | head -1

echo "=== DONE WA-W2 ==="
echo "dump=$DUMP"
echo "rollback=$ROLLBACK"
