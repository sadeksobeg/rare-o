/** Unit checks for post-QR 515 restart policy (no live socket). */
import { decideLinkCloseAction } from "../lib/whatsapp/link-close-policy";

let n = 0;
let bad = 0;
const ok = (v: boolean, name: string) => {
  n++;
  if (!v) {
    bad++;
    console.log("FAIL", name);
  }
};

const base = {
  restartRequired: 515,
  loggedOut: 401,
  hasCreds: true,
  restartBudgetRemaining: 1,
  awaitingPairingEntry: false,
  linkingInProgress: true,
  hadSuccessfulOpen: false,
};

// Happy path: QR scanned → creds saved → 515 → one restart
ok(
  decideLinkCloseAction({ ...base, code: 515 }) === "restart-once",
  "515 with creds + budget → restart-once"
);

// Second 515 in the same link attempt: stop
ok(
  decideLinkCloseAction({
    ...base,
    code: 515,
    restartBudgetRemaining: 0,
  }) === "fail-link",
  "515 without budget during link → fail-link"
);

// 515 without creds: cannot finish link
ok(
  decideLinkCloseAction({
    ...base,
    code: 515,
    hasCreds: false,
  }) === "fail-link",
  "515 without creds during link → fail-link"
);

// Ban-risk / terminal codes during link: no reconnect
for (const code of [401, 405, 428, 440] as const) {
  const action = decideLinkCloseAction({ ...base, code });
  const expect = code === 401 ? "auth-required" : "fail-link";
  ok(action === expect, `${code} during link → ${expect}`);
}

// Pairing code on screen (not yet scanned finish): hold, except 515 with creds
ok(
  decideLinkCloseAction({
    ...base,
    code: 428,
    linkingInProgress: false,
    awaitingPairingEntry: true,
  }) === "hold-pairing-code",
  "428 while awaiting pairing code → hold"
);

ok(
  decideLinkCloseAction({
    ...base,
    code: 515,
    linkingInProgress: false,
    awaitingPairingEntry: true,
  }) === "restart-once",
  "515 after pairing entry with creds → restart-once"
);

// Established session drop: normal reconnect
ok(
  decideLinkCloseAction({
    ...base,
    code: 428,
    linkingInProgress: false,
    awaitingPairingEntry: false,
    hadSuccessfulOpen: true,
  }) === "schedule-reconnect",
  "428 after open → schedule-reconnect"
);

console.log(`whatsapp-link-close: ${n - bad}/${n}`);
process.exit(bad ? 1 : 0);
