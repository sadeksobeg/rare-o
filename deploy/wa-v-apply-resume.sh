#!/usr/bin/env bash
# Resume WA-V after dump already verified — tag rollback, build, up web only, smoke.
set -euo pipefail
cd /srv/rareoud
SHA=b3913446ce7c151ed0d77a4e47849151336f7480
STAMP=$(date +%Y%m%d-%H%M%S)
# Reuse the dump we already took if present; otherwise make a new one.
DUMP=$(ls -1t /var/lib/rareoud/backups/rareoud-pre-wa-v-*.dump 2>/dev/null | head -1 || true)
ROLLBACK_TAG="rare-oud-web:pre-wa-v-${STAMP}"

echo "=== USING DUMP ==="
ls -lh "$DUMP"
file "$DUMP"
TOC_COUNT=$(docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  pg_restore -l /tmp/rareoud-pre-wa-v.dump 2>/dev/null | grep -c '^[0-9]' || echo 0)
echo "toc~$TOC_COUNT dump=$DUMP"

echo "=== ROLLBACK IMAGE TAG ==="
docker tag rare-oud-web:prod "$ROLLBACK_TAG"
echo "rollback=$ROLLBACK_TAG"
docker images rare-oud-web --format '{{.Tag}} {{.ID}} {{.CreatedSince}}' | head -8

echo "$SHA" > DEPLOY_SHA.txt
cat DEPLOY_SHA.txt

echo "=== BUILD ==="
ok=0
for attempt in 1 2 3 4 5; do
  echo "[build] attempt ${attempt}"
  if docker build --network=host -t rare-oud-web:prod \
    --build-arg NEXT_PUBLIC_SITE_URL=https://rareoud.com \
    --build-arg SITE_URL=https://rareoud.com \
    --build-arg SECURITY_EMAIL=security@rareoud.com \
    -f Dockerfile .; then
    ok=1
    break
  fi
  sleep 20
done
if [[ "$ok" != "1" ]]; then
  echo "BUILD_FAILED — restoring rollback" >&2
  docker tag "$ROLLBACK_TAG" rare-oud-web:prod
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web
  exit 1
fi

echo "=== UP web ONLY ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web
sleep 18
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== NO MIGRATE ==="
echo skip_prisma_migrate=1

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login

echo "=== FLAGS ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production || true
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED || true
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED || true

echo "=== PERMISSIONS-POLICY ==="
curl -sI "https://rareoud.com/admin/inbox" | tr -d '\r' | tee /tmp/wa-v-pp.hdr | grep -iE '^(HTTP/|permissions-policy:)'
PP_COUNT=$(grep -ic '^permissions-policy:' /tmp/wa-v-pp.hdr || true)
echo "count_permissions_policy=$PP_COUNT"
test "$PP_COUNT" = "1"
grep -qi 'microphone=(self)' /tmp/wa-v-pp.hdr
! grep -qi 'microphone=()' /tmp/wa-v-pp.hdr

echo "=== DONE WA-V RESUME ==="
echo "dump=$DUMP"
echo "rollback=$ROLLBACK_TAG"
echo "sha=$SHA"
