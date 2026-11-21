#!/usr/bin/env bash
set -euo pipefail
cd /srv/rareoud

echo "=== RESTORE last-known-good while rebuild prepares ==="
docker tag rare-oud-web:pre-w2-20261111-083245 rare-oud-web:prod
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
sleep 20
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps
curl -fsS http://127.0.0.1:3010/api/ready; echo
echo "restored_ok"

echo "=== BUILD with prisma openssl-3 binaryTarget ==="
ok=0
for attempt in 1 2 3 4 5; do
  echo "[build] attempt $attempt"
  if docker build --network=host --no-cache -t rare-oud-web:prod \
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
  echo "keeping restored pre-w2 image"
  exit 1
fi

echo "=== UP web + worker (W2 image) ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
sleep 20
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== MIGRATE ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  npx prisma migrate deploy

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login

echo "=== RUNTIME FLAGS ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  sh -c 'ffmpeg -version | head -1'

echo "=== DONE WA-W2 ==="
cat DEPLOY_SHA.txt
