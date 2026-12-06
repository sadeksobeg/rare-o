#!/usr/bin/env bash
# Media display fix (RoImage) + catalog/PDP/admin product UI polish.
# Web only — worker untouched. Additive migrate only.
set -euo pipefail
cd /srv/rareoud
SHA="${1:?SHA required}"
STAMP="$(date +%Y%m%d-%H%M%S)"
BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
DUMP="/var/lib/rareoud/backups/rareoud-pre-media-${STAMP}.dump"
ROLLBACK_TAG="rare-oud-web:pre-media-${STAMP}"

echo "=== DISK ==="
df -h / | sed -n '1,2p'
USE=$(df / | awk 'NR==2 {gsub(/%/,"",$5); print $5}')
if [[ "${USE}" -ge 82 ]]; then
  echo "pruning builder cache"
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

mkdir -p /var/lib/rareoud/backups
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  sh -c 'pg_dump -U rareoud -d rareoud -Fc -f /tmp/rareoud-pre-media.dump && ls -lh /tmp/rareoud-pre-media.dump'
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production cp \
  postgres:/tmp/rareoud-pre-media.dump "$DUMP"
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
  echo "WORKER_CHANGED — rolling web back"
  docker tag "$ROLLBACK_TAG" rare-oud-web:prod || true
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
  exit 4
fi

echo "=== HEALTH ==="
curl -fsS "http://127.0.0.1:3010/api/health" | head -c 400; echo
echo "=== UPLOADS SAMPLE ==="
curl -sI "http://127.0.0.1:3010/uploads/" | head -n 8 || true
echo DEPLOY_OK sha="$SHA"
