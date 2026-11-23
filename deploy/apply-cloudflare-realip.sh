#!/usr/bin/env bash
# rareoud.com only: trust CF-Connecting-IP from Cloudflare's networks, and pass
# the app a single visitor address (a client-sent X-Forwarded-For is dropped).
# Idempotent. Backs up, tests, reloads; restores on any failure.
set -euo pipefail
SITE=/etc/nginx/sites-available/rareoud.com
SNIP=/etc/nginx/snippets/cloudflare-realip-rareoud.conf
STAMP="$(date +%Y%m%d-%H%M%S)"
BK="/var/lib/rareoud/backups/nginx-rareoud.com-${STAMP}.conf"
TMP="$(mktemp)"

fetch() { curl -fsS --max-time 20 "https://www.cloudflare.com/$1"; echo; }
{
  echo "# Cloudflare networks - generated ${STAMP} by apply-cloudflare-realip.sh"
  { fetch ips-v4; fetch ips-v6; } | while read -r net; do
    [[ -z "$net" ]] && continue
    [[ "$net" =~ ^[0-9a-fA-F.:]+/[0-9]+$ ]] || { echo "bad range: $net" >&2; exit 1; }
    echo "set_real_ip_from $net;"
  done
  echo "real_ip_header CF-Connecting-IP;"
} > "$TMP"
COUNT=$(grep -c set_real_ip_from "$TMP")
[[ "$COUNT" -ge 15 ]] || { echo "REFUSING: only $COUNT ranges"; exit 2; }

nginx -t
cp -a "$SITE" "$BK"
[[ -f "$SNIP" ]] && cp -a "$SNIP" "${BK}.snippet"
restore() {
  cp -a "$BK" "$SITE"
  if [[ -f "${BK}.snippet" ]]; then cp -a "${BK}.snippet" "$SNIP"; else rm -f "$SNIP"; fi
  nginx -t && systemctl reload nginx
  echo "RESTORED"
}
trap 'restore' ERR

mkdir -p /etc/nginx/snippets
install -m 644 "$TMP" "$SNIP"
if ! grep -q cloudflare-realip-rareoud "$SITE"; then
  sed -i '/^    ssl_dhparam /a\
\
    include /etc/nginx/snippets/cloudflare-realip-rareoud.conf;' "$SITE"
fi
sed -i 's/\$proxy_add_x_forwarded_for/$remote_addr/' "$SITE"
grep -q cloudflare-realip-rareoud "$SITE"
! grep -q proxy_add_x_forwarded_for "$SITE"
nginx -t
systemctl reload nginx
sleep 2
curl -fsS --max-time 15 --resolve rareoud.com:443:127.0.0.1 https://rareoud.com/api/ready > /dev/null
trap - ERR
echo "OK ranges=$COUNT backup=$BK"
