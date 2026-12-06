# WhatsApp 405 — read-only diagnosis (no reconnect)

**Date observed:** 2026-12-06 · **Action taken:** none (no QR, no flag change, no container restart)

## Facts from production logs (prior session)

- Container `rare-oud-prod-worker-1` still the same instance started `2026-12-03T10:41:02Z`
- Health API reported `whatsapp.state=disconnected`
- Worker log sequence: `CONNECTING` → `Connection closed (code 405)` → exponential reconnect → `Reconnect attempts exhausted — manual intervention required`
- Outbound kill switch and connect-on-start were **not** changed during returns work

## Library

- Dependency in repo: `@whiskeysockets/baileys@6.7.24` (`package.json`)
- Baileys 6.x is the current major line used by this project; **405** from WhatsApp often means the multi-device session was rejected / replaced / logged out remotely (conflict, expired creds, or WhatsApp-side session kill) — not a Next.js bug

## Risk of more reconnects

Repeated automatic reconnect after 405 can look like session thrash and has been associated with number friction. The worker already stopped after max attempts — **leave it stopped until a human is present for a single QR pairing**.

## Proposed fix plan (await owner approval — do not execute)

1. **Read-only:** confirm `.wa-auth` / `WHATSAPP_AUTH_DIR` files still present; note mtimes; do not delete.
2. **One controlled reconnect window** with the owner on the machine: set connect temporarily, scan QR **once**, confirm `connected` in `/api/health`, then leave pacing flags as today (`WHATSAPP_OUTBOUND_ENABLED` unchanged unless separately approved).
3. If 405 returns immediately after a fresh QR: upgrade Baileys to the latest 6.x patch on a dedicated branch, rebuild **worker only** with owner present, re-pair once.
4. Never enable outbound as part of reconnect.

## Relation to returns

Returns aftercare does **not** depend on WhatsApp outbound. Admin badge + optional email/webhook cover ops notify without WA.
