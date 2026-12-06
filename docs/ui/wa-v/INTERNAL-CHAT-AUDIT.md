# Internal chat ↔ WhatsApp — read-only audit

**Date:** 2026-11-11 · **Mode:** audit only (no product code changes, no migrations, no deploy)  
**Evidence:** `docs/ui/wa-v/internal-chat/` + `INTERNAL-CHAT-AUDIT-RAW.json`  
**Local:** simulated platform-channel sends only; no WhatsApp outbound to real numbers

---

## 1) Inventory (short)

| Layer | What exists |
|---|---|
| **Model** | Same `WhatsAppConversation` + `WhatsAppMessage`. `channel` = `whatsapp` \| `platform` (migration `20261107111309`). `traderId` / `customerId` / desk link fields on conversation. `traderUnreadCount` for portal badge. |
| **Trader UI** | `/trader/messages` → `TraderMessageThread` + text-only `TraderMessageComposer`. Header icon + badge via `getTraderUnreadCount`. |
| **Trader API** | Server action `traderSendMessageAction` → `sendTraderPlatformMessage` (session `sub` only; no conversationId in client). |
| **Admin UI** | `/admin/inbox` rad thread — unified list; **no channel label on rad bubbles** (legacy `components/admin/message-bubble.tsx` had `channelPlatform`, rad does not). |
| **Admin send** | `adminSendWhatsAppTextAction`: enqueue WhatsApp; on `OUTBOUND_DISABLED` → `sendAdminPlatformMessage` (same thread). Media action: **no** platform fallback. |
| **Realtime** | Admin: SSE `/api/admin/inbox/events` (WhatsApp path publishes). Platform send helpers **do not** `publishInboxEvent`. Trader: **no** SSE/polling — SSR + `revalidatePath` on own send. |
| **Linking** | Prefer existing `traderId` conversation; else JID from trader phone (`normalizeUserJid`); else `trader-{id}@platform.local`. Manual link via inbox CRM controls (`linking.ts`). |
| **Same thread?** | **Yes — by design.** Portal + WhatsApp history share one conversation row when phone/JID/`traderId` unify. |
| **Notifications** | Trader: in-app badge only (`traderUnreadCount`). No `TraderNotification` / email for chat. Admin: inbox unread + list (live only if SSE fires). |
| **Media** | Trader composer: text-only. `/api/media/whatsapp/...` **admin session only**. |

---

## 2) Scenario table

| # | Scenario | Verdict | Evidence (1 line) | Sev |
|---|---|---|---|---|
| a | Trader (no WA) opens portal chat → admin sees; reply → trader sees; badges/receipts | **PARTIAL** | DB round-trip + badges WORKS (`e2e.db_roundtrip`); live admin SSE **BROKEN** (`liveText=0`); trader sees admin reply only after reload (`live=0 reload=1`); platform receipts stay `received`/`sent` (no read ticks) | P1 |
| b | Trader with WA + portal — one thread vs two; labels; duplicates | **PARTIAL** | Unification by phone/JID/traderId WORKS; trader UI labels «عبر المنصة»; **admin rad has 0 channel labels**; mixed channels store OK | P1 |
| c | Admin reply channel clarity / both / failure | **PARTIAL** | Prefer WA when outbound on; silent platform fallback when disabled; `platformFallbackNotice` unused; optimistic UI hardcodes `channel:"whatsapp"`; media has no fallback | P1 |
| d | Attachments both ways + voice | **MISSING** / **BROKEN** | Trader text-only; trader cannot fetch WA media (admin-only route → 404); admin media when outbound off fails closed | P1 |
| e | Realtime resilience (worker/SSE/reload/offline) | **BROKEN** / **PARTIAL** | Platform traffic never publishes SSE; reload recovers admin (`reload=2`) and trader (`reload=1`); no lost rows observed on reload | P1 |
| f | How each side is notified | **PARTIAL** | Trader badge on shell; no email/push; admin list unread + SSE gap for portal | P2 |
| g | Security: cross-tenant, notes/phone, limits, audit | **BROKEN** + **WORKS** | Cross-tenant `getTraderConversation` OK; notes not in trader DTO OK; media 404 OK; **same phone → other trader writes into owner’s thread while steal sees null** (`pollution:true`) **P0**; no trader send rate limit; `traderId` not unique | P0 |
| h | Trader UI quality 390 / 1440 RTL empty/error/loading | **WORKS** / **PARTIAL** | 1440+390 dark usable; channel labels present; empty state copy exists; no dedicated loading skeleton / weak error surface; light toggle shallow | P2 |

### Screenshots (≤12) — what I SEE

1. `internal-chat/t-messages-dark-1440.png` — Trader messages 1440 dark; platform labels; thread populated.  
2. `internal-chat/t-messages-dark-390.png` — Mobile 390 dark; RTL OK; bottom tabs; composer text-only.  
3. `internal-chat/t-messages-light-1440.png` — Light attempt; chat still readable.  
4. `internal-chat/a-inbox-thread-dark-1440.png` — Admin same Demo Trader thread; **no «عبر المنصة» on bubbles**.  
5. `internal-chat/a-inbox-after-platform-send-dark-1440.png` — After portal send while SSE open: **new text not live** (`liveText=0`).  
6. `internal-chat/a-inbox-reload-dark-1440.png` — After reload: portal texts present (`reload=2`).  
7. `internal-chat/t-messages-after-admin-reload-1440.png` — Trader needs reload to see admin reply.  
8. `internal-chat/t-messages-composer-send-1440.png` — Trader composer send works (`sent=1`).  

Raw: `INTERNAL-CHAT-AUDIT-RAW.json`, `internal-chat/UI-RESULTS.json`.

---

## 3) Verdict

**Not professional-grade yet as a dual-channel desk.** The data model (one thread + `channel`) is the right shape and basic send/read/badge paths work after refresh. Live ops, channel clarity in admin, media parity, and a **same-phone ownership hole** block a “solid” call.

---

## 4i) Smallest fix set to reach “professional” (ranked)

| Rank | Fix | Why | Effort |
|---|---|---|---|
| 1 | **P0** Refuse / isolate when `waChatId` already has a different `traderId`; never write into another trader’s thread; ideally unique `(phone)` / guard in `ensureTraderConversation` | Stops cross-account pollution | S |
| 2 | **P1** `publishInboxEvent` from `sendTraderPlatformMessage` + `sendAdminPlatformMessage` | Admin inbox live for portal traffic | S |
| 3 | **P1** Trader lightweight poll or SSE (even 5–10s poll) on `/trader/messages` | Admin→trader feels live | S–M |
| 4 | **P1** Channel chip on **rad** bubbles + show `platformFallbackNotice` when fallback used; set optimistic channel correctly | Stops silent WA-vs-portal confusion | S |
| 5 | **P1** Trader send rate limit (reuse login-style bucket) | Spam resistance | S |
| 6 | **P1** Either allow trader-authenticated media read for *their* `traderId` conversation, or hide media in trader UI until then | Broken WA media in portal | M |
| 7 | **P2** `@@unique` / enforce one conversation per `traderId`; mark platform outbound `read` when trader opens thread | Consistency | S |

---

## 4ii) W3 list — only if measured need

| W3 idea | Needed? |
|---|---|
| Virtualization / load-older | **Not needed now** — demo trader thread tens of msgs; no lag measured |
| Keyboard shortcuts | **Not needed** for professionalism of dual-channel |
| Desktop notifications | **Optional later** — badge exists; realtime gap (#2–3) is the real issue first |
| Categorized templates | **Not needed** for this audit scope (admin QR already seeded separately) |

---

## 4iii) Recommend NOT building (now)

- Full trader media/voice parity with WhatsApp composer  
- Separate second inbox / second thread model  
- Email/push for every chat message before live SSE/poll works  
- Dual-send (WA + platform always) — prefer explicit channel + honest fallback  

---

**Stop.** Awaiting owner decision on the smallest fix set (suggest 1→5 first).
