# Returns / storefront hourly health cron (VPS)

Probe script: `scripts/returns-hourly-health.sh`

Checks each hour:

| Probe | Default |
|---|---|
| Homepage | `GET /` |
| Product page | `RAREOUD_HEALTH_PRODUCT_PATH` or first `/product/...` from `/catalog`, else `/catalog` |
| Returns | `GET /returns` |
| Local ready | `GET http://127.0.0.1:3010/api/ready` |
| Web 5xx | `docker logs --since 65m rare-oud-prod-web-1` (fail if count > 20) |

On failure: appends to the log, writes `/var/log/rareoud/hourly-health.ALERT`, optional webhook, exit `1`.

**Do not install from the laptop.** Run these only when SSH to the VPS works.

## Install (root on VPS)

```bash
cd /srv/rareoud   # after release sync, or copy from a clean main checkout
install -m 0755 scripts/returns-hourly-health.sh /usr/local/bin/rareoud-hourly-health.sh
mkdir -p /var/log/rareoud

# cron.d (recommended) — minute 7 every hour
cat >/etc/cron.d/rareoud-hourly-health <<'EOF'
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
7 * * * * root /usr/local/bin/rareoud-hourly-health.sh >> /var/log/rareoud/hourly-health.cron 2>&1 || echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) cron-wrapper-fail" >> /var/log/rareoud/hourly-health.ALERT
EOF
chmod 644 /etc/cron.d/rareoud-hourly-health
```

Optional product PDP pin (stable slug):

```bash
# e.g. in /etc/environment or a small env file sourced by a wrapper
export RAREOUD_HEALTH_PRODUCT_PATH=/product/your-published-slug
```

Optional alert webhook (no PII in payload):

```bash
export RAREOUD_HEALTH_ALERT_WEBHOOK='https://example.invalid/hooks/rareoud-health'
```

## Verify

```bash
/usr/local/bin/rareoud-hourly-health.sh; echo exit=$?
tail -n 5 /var/log/rareoud/hourly-health.log
ls -la /var/log/rareoud/hourly-health.ALERT 2>/dev/null || echo 'no alert file (ok if last run passed)'
```

## Uninstall

```bash
rm -f /etc/cron.d/rareoud-hourly-health /usr/local/bin/rareoud-hourly-health.sh
```
