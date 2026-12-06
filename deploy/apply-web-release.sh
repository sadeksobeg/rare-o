#!/usr/bin/env bash
# Generic web-only release. Run on the VPS after the source tarball is extracted.
#   bash deploy/apply-web-release.sh <full-sha>
# DB dump + rollback image first; the WhatsApp worker is never touched.
set -euo pipefail
cd /srv/rareoud
SHA="${1:?SHA required}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DUMP="/var/lib/rareoud/backups/rareoud-pre-release-${STAMP}.dump"
ROLLBACK="rare-oud-web:pre-release-${STAMP}"
DC="docker compose -p rare-oud-prod -f docker-compose.prod.yml --env-file .env.production"
worker() { docker inspect -f '{{.Id}} {{.State.StartedAt}}' rare-oud-prod-worker-1; }
restore() { docker tag "$ROLLBACK" rare-oud-web:prod; $DC up -d --no-deps web; }

# Gate: DEPLOY SHA must equal origin/main tip recorded by release-from-main.sh
# (mandatory — do not call this script with an ad-hoc SHA).
if [[ ! -f /tmp/rareoud-expected-main-sha.txt ]]; then
  echo "REFUSING: missing /tmp/rareoud-expected-main-sha.txt — run deploy/release-from-main.sh"
  exit 6
fi
WANT="$(tr -d ' \r\n' </tmp/rareoud-expected-main-sha.txt)"
[[ -n "$WANT" ]] || { echo "REFUSING empty expected-main SHA"; exit 6; }
[[ "$SHA" == "$WANT" ]] || { echo "REFUSING SHA drift want=$WANT got=$SHA (must be origin/main tip)"; exit 6; }

# Dirty tree: explicit marker (rsync host has no .git) and/or dirty git checkout
if [[ -f .RO_DIRTY_TREE ]]; then
  echo "REFUSING dirty tree marker .RO_DIRTY_TREE"
  exit 7
fi
if [[ -d .git ]]; then
  if [[ -n "$(git status --porcelain 2>/dev/null || true)" ]]; then
    echo "REFUSING dirty git working tree"
    exit 7
  fi
  if git rev-parse --verify origin/main >/dev/null 2>&1; then
    MAIN_TIP="$(git rev-parse origin/main)"
    [[ "$SHA" == "$MAIN_TIP" ]] || {
      echo "REFUSING SHA != origin/main tip want=$MAIN_TIP got=$SHA"
      exit 6
    }
  fi
fi

USE=$(df / | awk 'NR==2 {gsub(/%/,"",$5); print $5}')
[[ "$USE" -lt 82 ]] || { echo "REFUSING disk ${USE}%"; exit 5; }
if grep -qE 'WA_V_GATE_MOCK_CONNECTED|GATE_MOCK|WA_V_SEED' .env.production docker-compose.prod.yml; then echo REFUSING mock flag; exit 2; fi
W0="$(worker)"

mkdir -p /var/lib/rareoud/backups
$DC exec -T postgres pg_dump -U rareoud -d rareoud -Fc > "$DUMP"
SIZE=$(stat -c%s "$DUMP")
[[ "$SIZE" -ge 20000 ]] || { echo REFUSING dump tiny; exit 3; }
$DC exec -T postgres pg_restore -l < "$DUMP" > /dev/null
echo "dump=$DUMP bytes=$SIZE readable=ok"
docker tag rare-oud-web:prod "$ROLLBACK"
echo "rollback=$ROLLBACK"

ok=0
for attempt in 1 2 3; do
  echo "[build] attempt $attempt"
  if docker build --network=host -t rare-oud-web:candidate \
    --build-arg NEXT_PUBLIC_SITE_URL=https://rareoud.com --build-arg SITE_URL=https://rareoud.com \
    --build-arg SECURITY_EMAIL=security@rareoud.com --build-arg GIT_SHA="$SHA" \
    --build-arg BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)" -f Dockerfile . > /tmp/rareoud-build.log 2>&1; then ok=1; break; fi
  tail -15 /tmp/rareoud-build.log; sleep 15
done
[[ "$ok" == 1 ]] || { echo BUILD_FAILED live site unchanged; exit 1; }
docker tag rare-oud-web:candidate rare-oud-web:prod
$DC run --rm --no-deps -T web npx prisma migrate deploy < /dev/null || { docker tag "$ROLLBACK" rare-oud-web:prod; echo MIGRATE_FAILED; exit 1; }
$DC up -d --no-deps web

healthy=0
for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:3010/api/ready >/dev/null 2>&1 && { healthy=1; break; }; sleep 3; done
[[ "$healthy" == 1 ]] || { $DC logs --tail 40 web; restore; echo UNHEALTHY rolled back; exit 4; }
[[ "$W0" == "$(worker)" ]] || { restore; echo WORKER_CHANGED rolled back; exit 4; }
echo "$SHA" > DEPLOY_SHA.txt
curl -fsS https://rareoud.com/api/health; echo
echo "DONE sha=$SHA worker=unchanged"

# Housekeeping, only after a healthy release: the two newest rollback images and
# a bounded build cache stay. Database dumps, volumes and other images are never
# touched, and nothing here can fail a release that is already live.
cleanup() {
  local tag
  docker image ls rare-oud-web --format '{{.Tag}}' | { grep -E '^pre-release-[0-9]{8}-[0-9]{6}$' || true; } | sort -r | tail -n +3 |
    while read -r tag; do
      if docker rmi "rare-oud-web:$tag" >/dev/null 2>&1; then echo "cleanup: removed $tag"; else echo "cleanup: kept $tag (in use)"; fi
    done
  # Flag renamed in newer Docker; both keep the most recent 6 GB.
  docker builder prune -f --keep-storage 6GB 2>/dev/null | tail -1 || docker builder prune -f --reserved-space 6GB 2>/dev/null | tail -1
  echo "cleanup: disk $(df / | awk 'NR==2 {print $5}')"
}
cleanup || echo "cleanup: skipped (release is live and unaffected)"
