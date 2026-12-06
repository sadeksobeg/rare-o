#!/usr/bin/env bash
# Sync only changed source files to the VPS, then rebuild web (worker untouched).
# Usage from Windows (Git Bash / WSL) or any machine with rsync+ssh:
#   bash deploy/rsync-web.sh
# Optional: RO_SSH_KEY=/path/to/key RO_HOST=root@72.62.155.198 RO_SHA=label
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOST="${RO_HOST:-root@72.62.155.198}"
KEY="${RO_SSH_KEY:-$HOME/.ssh/id_ed25519_rareoud}"
REMOTE="${RO_REMOTE:-/srv/rareoud}"
SHA="${RO_SHA:-$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo local)}-rsync"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

SSH=(ssh -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new)
RSYNC=(rsync -az --delete
  --exclude node_modules
  --exclude .next
  --exclude .git
  --exclude .env
  --exclude .env.*
  --exclude .wa-auth
  --exclude docs
  --exclude coverage
  --exclude playwright-report
  --exclude test-results
  --exclude .cursor
  --exclude backups
  --exclude tmp
  --exclude '*.tgz'
  --exclude .DS_Store
  -e "ssh -i $KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
)

echo "=== rsync → ${HOST}:${REMOTE} ==="
"${RSYNC[@]}" "$ROOT/" "${HOST}:${REMOTE}/"

echo "=== remote rebuild (web only) ==="
"${SSH[@]}" "$HOST" bash -s -- "$SHA" "$STAMP" "$BUILD_TIME" <<'REMOTE'
set -euo pipefail
SHA="$1"; STAMP="$2"; BUILD_TIME="$3"
cd /srv/rareoud
DUMP="/var/lib/rareoud/backups/rareoud-pre-rsync-${STAMP}.dump"
ROLLBACK="rare-oud-web:pre-rsync-${STAMP}"

USE=$(df / | awk 'NR==2 {gsub(/%/,"",$5); print $5}')
if [[ "${USE}" -ge 82 ]]; then
  echo "disk ${USE}% — pruning builder cache"
  docker builder prune -af
fi

set +e
grep -nE 'WA_V_GATE_MOCK_CONNECTED|GATE_MOCK|WA_V_SEED' .env.production docker-compose.prod.yml >/dev/null 2>&1
HIT=$?
set -e
[[ "$HIT" != "0" ]] || { echo REFUSING mock flag; exit 2; }

WORKER_ID_BEFORE="$(docker inspect -f '{{.Id}}' rare-oud-prod-worker-1)"
WORKER_STARTED_BEFORE="$(docker inspect -f '{{.State.StartedAt}}' rare-oud-prod-worker-1)"

mkdir -p /var/lib/rareoud/backups
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  sh -c 'pg_dump -U rareoud -d rareoud -Fc -f /tmp/rareoud-pre-rsync.dump && ls -lh /tmp/rareoud-pre-rsync.dump'
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production cp \
  postgres:/tmp/rareoud-pre-rsync.dump "$DUMP"
SIZE=$(stat -c%s "$DUMP")
[[ "$SIZE" -ge 20000 ]] || { echo REFUSING dump tiny; exit 3; }

docker tag rare-oud-web:prod "$ROLLBACK" || true
echo "$SHA" > DEPLOY_SHA.txt

ok=0
for attempt in 1 2 3; do
  echo "[build] attempt $attempt sha=$SHA"
  if docker build --network=host -t rare-oud-web:prod \
    --build-arg NEXT_PUBLIC_SITE_URL=https://rareoud.com \
    --build-arg SITE_URL=https://rareoud.com \
    --build-arg SECURITY_EMAIL=security@rareoud.com \
    --build-arg GIT_SHA="$SHA" \
    --build-arg BUILD_TIME="$BUILD_TIME" \
    -f Dockerfile .; then ok=1; break; fi
  sleep 15
done
if [[ "$ok" != "1" ]]; then
  docker tag "$ROLLBACK" rare-oud-web:prod || true
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
  echo BUILD_FAILED; exit 1
fi

docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production run --rm --no-deps web \
  npx prisma migrate deploy || { docker tag "$ROLLBACK" rare-oud-web:prod || true; echo MIGRATE_FAILED; exit 1; }

docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
sleep 20

WORKER_ID_AFTER="$(docker inspect -f '{{.Id}}' rare-oud-prod-worker-1)"
WORKER_STARTED_AFTER="$(docker inspect -f '{{.State.StartedAt}}' rare-oud-prod-worker-1)"
if [[ "$WORKER_ID_BEFORE" != "$WORKER_ID_AFTER" || "$WORKER_STARTED_BEFORE" != "$WORKER_STARTED_AFTER" ]]; then
  echo WORKER_CHANGED; docker tag "$ROLLBACK" rare-oud-web:prod || true
  docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production up -d --no-deps web
  exit 4
fi

# Keep last two rollback tags; drop older pre-rsync / dangling images only
docker image prune -f >/dev/null || true
curl -fsS http://127.0.0.1:3010/api/ready; echo
curl -sS https://rareoud.com/api/health; echo
docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production exec -T web \
  printenv WHATSAPP_CONNECT_ON_START RO_GIT_SHA RO_BUILD_TIME
echo DONE dump=$DUMP rollback=$ROLLBACK
REMOTE
