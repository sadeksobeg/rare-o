#!/usr/bin/env bash
# Hidden admin login + mobile brokerage CTA. Web only. Worker is not restarted.
set -euo pipefail
cd /srv/rareoud
SHA="${1:?SHA required}"
STAMP="$(date +%Y%m%d-%H%M%S)"
BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
DUMP="/var/lib/rareoud/backups/rareoud-pre-gate-${STAMP}.dump"
ROLLBACK_TAG="rare-oud-web:pre-gate-${STAMP}"
KEY_FILE="${2:-/root/ro-admin-key}"

echo "=== DISK ==="
df -h / | sed -n '1,2p'
USE=$(df / | awk 'NR==2 {gsub(/%/,"",$5); print $5}')
if [[ "${USE}" -ge 82 ]]; then
  echo "pruning builder cache only"
  docker builder prune -af
fi

echo "=== WORKER BEFORE ==="
docker inspect rare-oud-prod-worker-1 --format 'id={{.Id}} started={{.State.StartedAt}} status={{.State.Status}}'
WORKER_ID_BEFORE="$(docker inspect -f '{{.Id}}' rare-oud-prod-worker-1)"
WORKER_STARTED_BEFORE="$(docker inspect -f '{{.State.StartedAt}}' rare-oud-prod-worker-1)"

set +e
grep -nE 'WA_V_GATE_MOCK_CONNECTED|GATE_MOCK|WA_V_SEED' .env.production docker-compose.prod.yml >/dev/null 2>&1
ENV_HIT=$?
set -e
[[ "$ENV_HIT" != "0" ]] || { echo REFUSING: mock flag; exit 2; }
echo env_guard=ok

if [[ ! -s "$KEY_FILE" ]]; then
  echo "REFUSING: missing key file" >&2
  exit 2
fi
KEY="$(tr -d '[:space:]' < "$KEY_FILE")"
rm -f "$KEY_FILE"
if [[ "${#KEY}" -lt 32 ]] || [[ ! "$KEY" =~ ^[A-Za-z0-9_-]+$ ]]; then
  echo "REFUSING: key failed charset check len=${#KEY}" >&2
  exit 2
fi
touch .env.production
if grep -q '^ADMIN_LOGIN_KEY=' .env.production; then
  echo "REFUSING: ADMIN_LOGIN_KEY already set; not overwriting" >&2
  exit 2
fi
printf '\nADMIN_LOGIN_KEY="%s"\n' "$KEY" >> .env.production
chmod 600 .env.production
echo "key_installed len=${#KEY}"
unset KEY

mkdir -p /var/lib/rareoud/backups
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  sh -c 'pg_dump -U rareoud -d rareoud -Fc -f /tmp/rareoud-pre-gate.dump && ls -lh /tmp/rareoud-pre-gate.dump'
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production cp \
  postgres:/tmp/rareoud-pre-gate.dump "$DUMP"
SIZE=$(stat -c%s "$DUMP")
[[ "$SIZE" -ge 20000 ]] || { echo REFUSING dump tiny; exit 3; }
echo "dump=$DUMP bytes=$SIZE"

docker tag rare-oud-web:prod "$ROLLBACK_TAG" || true
echo "rollback=$ROLLBACK_TAG"
echo "$SHA" > DEPLOY_SHA.txt

ok=0
for attempt in 1 2 3 4 5; do
  echo "[build] attempt $attempt sha=$SHA builtAt=$BUILD_TIME"
  if docker build --network=host -t rare-oud-web:prod \
    --build-arg NEXT_PUBLIC_SITE_URL=https://rareoud.com \
    --build-arg SITE_URL=https://rareoud.com \
    --build-arg SECURITY_EMAIL=security@rareoud.com \
    --build-arg GIT_SHA="$SHA" \
    --build-arg BUILD_TIME="$BUILD_TIME" \
    -f Dockerfile .; then ok=1; break; fi
  sleep 20
done
if [[ "$ok" != "1" ]]; then
  docker tag "$ROLLBACK_TAG" rare-oud-web:prod || true
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
  echo BUILD_FAILED
  exit 1
fi

echo "=== migrate ==="
if ! docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production run --rm --no-deps web \
  npx prisma migrate deploy; then
  docker tag "$ROLLBACK_TAG" rare-oud-web:prod || true
  echo MIGRATE_FAILED
  exit 1
fi

docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
sleep 25

echo "=== WORKER AFTER ==="
docker inspect rare-oud-prod-worker-1 --format 'id={{.Id}} started={{.State.StartedAt}} status={{.State.Status}}'
WORKER_ID_AFTER="$(docker inspect -f '{{.Id}}' rare-oud-prod-worker-1)"
WORKER_STARTED_AFTER="$(docker inspect -f '{{.State.StartedAt}}' rare-oud-prod-worker-1)"
if [[ "$WORKER_ID_BEFORE" != "$WORKER_ID_AFTER" || "$WORKER_STARTED_BEFORE" != "$WORKER_STARTED_AFTER" ]]; then
  echo "WORKER_CHANGED — refusing success; rolling web back"
  docker tag "$ROLLBACK_TAG" rare-oud-web:prod || true
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
  exit 4
fi
echo worker_unchanged=ok

curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS https://rareoud.com/api/health; echo
curl -sS -o /dev/null -w "health=%{http_code}\n" https://rareoud.com/api/health
curl -sS -o /dev/null -w "admin_login=%{http_code}\n" https://rareoud.com/admin/login
curl -sS -o /dev/null -w "admin_root=%{http_code}\n" https://rareoud.com/admin
curl -sS -o /dev/null -w "wrong_gate=%{http_code}\n" https://rareoud.com/e/wrong
SECRET="$(awk -F= '/^ADMIN_LOGIN_KEY=/{gsub(/"/,"",$2); print $2}' .env.production | tr -d '[:space:]')"
CODE="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:3010/e/${SECRET}")"
echo "secret_login=${CODE}"
unset SECRET
if [[ "$CODE" != "200" ]]; then
  echo "SECRET_LOGIN_FAILED"
  exit 5
fi

docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START WHATSAPP_OUTBOUND_ENABLED RO_GIT_SHA RO_BUILD_TIME
echo DONE
