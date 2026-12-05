#!/usr/bin/env bash
set -euo pipefail
cd /srv/rareoud

STAMP=$(date +%Y%m%d-%H%M%S)
DUMP=/var/lib/rareoud/backups/rareoud-pre-w2-${STAMP}.dump
ROLLBACK=rare-oud-web:pre-w2-${STAMP}

echo "=== DISK ==="
df -h / | sed -n '1,2p'

echo "=== FLAGS (file) ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production

echo "=== MIGRATION (additive only) ==="
ls -la prisma/migrations/20261111100000_wa_w2_inbox_actions_media/
sed -n '1,25p' prisma/migrations/20261111100000_wa_w2_inbox_actions_media/migration.sql

echo "=== PG_DUMP (inside postgres container, then docker cp) ==="
mkdir -p /var/lib/rareoud/backups
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  sh -c 'pg_dump -U rareoud -d rareoud -Fc -f /tmp/rareoud-pre-w2.dump && ls -lh /tmp/rareoud-pre-w2.dump'
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production cp \
  postgres:/tmp/rareoud-pre-w2.dump "$DUMP"
ls -lh "$DUMP"
file "$DUMP"
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  pg_restore -l /tmp/rareoud-pre-w2.dump > /tmp/wa-w2-pg-restore.list
sed -n '1,15p' /tmp/wa-w2-pg-restore.list
echo "dump=$DUMP"

echo "=== ROLLBACK TAG ==="
docker tag rare-oud-web:prod "$ROLLBACK"
echo "rollback=$ROLLBACK"
docker images rare-oud-web --format '{{.Tag}} {{.ID}} {{.CreatedSince}}' | head -8

echo "=== DEPLOY_SHA ==="
printf '%s\n' '30344ba6f962eb59564b71eb69f24ffd9ebc6d37' > DEPLOY_SHA.txt
cat DEPLOY_SHA.txt

echo "=== BUILD (retry next/font flakes) ==="
ok=0
for attempt in 1 2 3 4 5; do
  echo "[build] attempt $attempt"
  if docker build --network=host -t rare-oud-web:prod \
    --build-arg NEXT_PUBLIC_SITE_URL=https://rareoud.com \
    --build-arg SITE_URL=https://rareoud.com \
    --build-arg SECURITY_EMAIL=security@rareoud.com \
    -f Dockerfile .; then
    ok=1
    break
  fi
  echo "[build] failed; sleeping 20s"
  sleep 20
done
if [ "$ok" != 1 ]; then
  echo BUILD_FAILED
  exit 1
fi

echo "=== UP web + worker ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
sleep 15
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== MIGRATE ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  npx prisma migrate deploy

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login

echo "=== RUNTIME FLAGS (process env) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED

echo "=== FFMPEG (worker) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  sh -c 'ffmpeg -version | head -1'

echo "=== DONE WA-W2 ==="
echo "dump=$DUMP"
echo "rollback=$ROLLBACK"
cat DEPLOY_SHA.txt
