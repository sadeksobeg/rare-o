#!/usr/bin/env bash
set -euo pipefail
cd /srv/rareoud

echo "=== IMAGE ==="
docker images rare-oud-web --format '{{.Tag}} {{.ID}} {{.CreatedSince}}' | head -6

echo "=== PS ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== MIGRATE STATUS ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  npx prisma migrate status

echo "=== KILL SWITCH (must be false) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  psql -U rareoud -d rareoud -c 'SELECT id, state, "outboundKillSwitch", "outboundKillSwitchAt", "outboundKillSwitchBy" FROM "WhatsAppConnectionHealth";'

echo "=== FLAGS FILE ==="
grep -E '^(WHATSAPP_CONNECT_ON_START|WHATSAPP_OUTBOUND_ENABLED)=' .env.production

echo "=== FLAGS WEB (CONNECT hardcoded false in compose — intentional) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED

echo "=== FLAGS WORKER ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED

echo "=== FFMPEG ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  sh -c 'which ffmpeg; ffmpeg -version | head -1'

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login

echo "=== SSE (401 without cookie = nginx reaches app) ==="
curl -sS -m 3 -o /tmp/sse.out -w "sse_http=%{http_code}\n" \
  -H "Accept: text/event-stream" \
  https://rareoud.com/api/admin/whatsapp/events || true
head -c 160 /tmp/sse.out; echo

echo "=== DUMP + ROLLBACK ==="
ls -lh /var/lib/rareoud/backups/rareoud-pre-w2-*.dump | tail -5
file /var/lib/rareoud/backups/rareoud-pre-w2-20261111-082943.dump
echo "rollback_tags:"
docker images rare-oud-web --format '{{.Tag}}' | grep pre-w2 || true

echo "=== W2 TABLES (spot) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  psql -U rareoud -d rareoud -c 'SELECT COUNT(*) AS quick_replies FROM "WhatsAppQuickReplyTemplate";'

echo "=== DISK ==="
df -h / | sed -n '1,2p'

echo "=== SHA ==="
cat DEPLOY_SHA.txt
echo "=== VERIFY OK ==="
