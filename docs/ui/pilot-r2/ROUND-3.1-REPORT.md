# Round 3.1 — Inbox defect fixes

Branch: `ui/pilot-world-class` · Scope: `/admin/inbox*` presentation only · No push/deploy · No WhatsApp worker · `.env` untouched.

## WhatsApp kill-switches (VPS, verified this round)

| Flag | Value |
|---|---|
| `WHATSAPP_CONNECT_ON_START` | `false` |
| `WHATSAPP_OUTBOUND_ENABLED` | `false` |

## Fixes

1. **Avatar digits** — nameless / phone-like `displayName` now renders `UserRound`; real names keep the first letter (`RadAvatar`).
2. **Raw `[unsupported:sticker]`** — `humanizeInboxPreview` / `humanizeMessageBody` map tags to dictionary labels (ملصق / صورة / مقطع صوتي / ملف / رسالة غير مدعومة). Never shown raw.
3. **Empty preview/time** — empty stored preview shows `—`; compact time when `lastMessageAt` exists. Rows with no DB preview stay empty by data (not invented).
4. **Purple search/composer** — caused by `globals.css` dark-portal input fill (`--ro-bg-elevated` / `#4c4666`). Inbox chrome now forces transparent / `--rad-c0` (scoped).
5. **Add-note clip** — `.rad-note-compose` flex with `min-width:0` on the field and `flex-shrink:0` on the button.
6. **LinkedRecordPanel** — visual skin only (`rad-rec` / `rad-btn rad-gh rad-sm`); link/unlink/CRM actions unchanged.
7. **Mobile overflow / off-canvas hit-testing** — logical padding, `overflow-x: hidden`, and `pointer-events: none` on off-canvas `.rad-xp` until `.rad-xo`.

## Verification

- `npx tsc --noEmit` — clean
- lint on touched files — clean
- `npx tsx scripts/pilot-r31-preview-check.mjs` — `PREVIEW_OK`
- DOM gate (`scripts/pilot-r31-verify-dom.mjs`): `digitAvatars=[]`, `rawUnsupported=false`, `hOverflow=false`, search input `rgba(0,0,0,0)`
- Screenshots (ar × dark/light × 1440/1100/390): `docs/ui/pilot-r2/round3.1-*.png` (12 files)
- Shot script also logged `NO_H_OVERFLOW` / `NO_RAW_UNSUPPORTED` for every combo

## Assets copied into repo

- `docs/ui/CLAUDE_CODE_MASTER_PLAN_ADMIN_TRADER.md`
- `docs/ui/ui-kit/` (10 HTML pages + `ref/` + fonts)

## Not done / honest gaps

- Conversations with empty `lastMessagePreview` / null `lastMessageAt` still show `—` — no fabricated copy.
- Nested `BusinessContextPanel` inside the linked panel keeps its pre-pilot inner markup; outer chrome is rad-skinned.
- Connection pairing/disconnect buttons remain inert (unchanged from Part B).

## Suggested additions

None required for 3.1.

## Stop

Awaiting written owner approval before Round 4 (foundation + requests list).
