#!/usr/bin/env bash
set -euo pipefail
cd /srv/rareoud

STAMP=$(date +%Y%m%d-%H%M%S)
ROLLBACK=rare-oud-web:pre-w2-hotfix-${STAMP}

echo "=== DISK ==="
df -h / | sed -n '1,2p'

echo "=== ROLLBACK TAG (current prod) ==="
docker tag rare-oud-web:prod "$ROLLBACK"
echo "rollback=$ROLLBACK"

echo "=== SHA ==="
printf '%s\n' 'd4887c439f93c6051d21f5483e6934c6ed76108e' > DEPLOY_SHA.txt
cat DEPLOY_SHA.txt

echo "=== BUILD ==="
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
  sleep 20
done
if [ "$ok" != 1 ]; then
  echo BUILD_FAILED
  docker tag "$ROLLBACK" rare-oud-web:prod
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
  exit 1
fi

echo "=== UP ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d web worker
sleep 18
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production ps

echo "=== SMOKE ==="
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login

echo "=== FLAGS ==="
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T worker \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED

echo "=== DONE HOTFIX ==="
echo "rollback=$ROLLBACK"
cat DEPLOY_SHA.txt
