"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, KeyRound, LoaderCircle, OctagonX, QrCode, RefreshCw, Unlink, X } from "lucide-react";
import type { InboxHealthView } from "@/lib/whatsapp/messaging/inbox";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import {
  adminRequestWhatsAppPairingAction,
  adminSetOutboundGlobalRateAction,
  adminSetOutboundKillSwitchAction,
  adminWhatsAppLogoutAction,
  adminWhatsAppReconnectAction,
} from "@/app/whatsapp-actions";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Modal } from "@/components/ui-kit/modal";
import { KillSwitchBannerText } from "@/components/admin/rad/inbox/kill-switch-banner-text";
import { cn } from "@/lib/utils";
import {
  classifyMicError,
  micErrorMessage,
} from "@/lib/whatsapp/messaging/mic-errors";
import { Mic } from "lucide-react";

function pillState(health: InboxHealthView): "connected" | "outbound-off" | "disconnected" | "reconnecting" {
  if (health.outboundKillSwitch) return "outbound-off";
  if (health.state === "CONNECTED") {
    return health.outboundEnabled ? "connected" : "outbound-off";
  }
  // CONNECTING is used both for fresh pairing and for restore — do not treat it
  // as "session exists / reconnecting" or the pairing form (and code) disappear.
  if (health.state === "RECONNECTING") return "reconnecting";
  return "disconnected";
}

/**
 * Connection pill (opens the sheet) + the sheet itself. Pairing is live
 * (owner-requested 2026-11-12): it queues a linkCommand the worker executes
 * and shows the code/QR it reports back. Disconnect queues worker logout
 * (clears the saved session). Emergency outbound kill is live — DB flag,
 * confirm dialog, reversible.
 */
export function RadConnectionSheet({
  health,
  ib,
  locale = "ar",
  readOnly = false,
}: {
  /** Support: see the state, reconnect a saved session, test the mic — nothing else. */
  readOnly?: boolean;
  health: InboxHealthView;
  ib: Dictionary["ib"];
  locale?: Locale;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [confirmKill, setConfirmKill] = useState(false);
  const [confirmResume, setConfirmResume] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [reason, setReason] = useState("");
  const [rateDraft, setRateDraft] = useState(String(health.outboundGlobalRatePerMin || 20));
  const router = useRouter();
  const [phone, setPhone] = useState(health.pairingPhone ?? "");
  const [pairError, setPairError] = useState<string | null>(null);
  /** Keeps the pairing form visible after «طلب الرمز» until code/QR arrives. */
  const [pairingHold, setPairingHold] = useState(false);
  const phoneDigits = phone.replace(/\D/g, "");
  const pairingShown = Boolean(health.pairingCode || health.qrDataUrl);
  const awaitingWorker =
    health.linkCommand === "pair" || health.linkCommand === "qr";
  const state = pillState(health);
  // Ops/disconnect panel only when truly linked or restoring a known session —
  // not while requesting a pairing code (CONNECTING opens the socket first).
  const showOpsPanel =
    !pairingShown &&
    !awaitingWorker &&
    !pairingHold &&
    health.state !== "CONNECTING" &&
    (state === "connected" ||
      state === "outbound-off" ||
      (health.state === "RECONNECTING" && Boolean(health.lastConnectedAt)));

  function requestPairing(wantQr: boolean) {
    setPairError(null);
    setPairingHold(true);
    startTransition(async () => {
      const result = await adminRequestWhatsAppPairingAction(phone, wantQr);
      if (!result.ok) {
        setPairingHold(false);
        setPairError(
          result.error === "INVALID_PHONE" ? ib.pairInvalidPhone : ib.pairFailed
        );
        return;
      }
      router.refresh();
    });
  }

  const reconnecting = health.linkCommand === "reconnect";
  const loggingOut = health.linkCommand === "logout";

  function requestReconnect() {
    setPairError(null);
    startTransition(async () => {
      const result = await adminWhatsAppReconnectAction();
      if (!result.ok) {
        setPairError(ib.pairFailed);
        return;
      }
      router.refresh();
    });
  }

  function requestLogout() {
    setPairError(null);
    setPairingHold(false);
    startTransition(async () => {
      const result = await adminWhatsAppLogoutAction();
      if (!result.ok) {
        toast.error(ib.connSheetDisconnectError);
        return;
      }
      toast.success(ib.connSheetDisconnectDone);
      setConfirmLogout(false);
      router.refresh();
    });
  }

  const triggerRef = useRef<Element | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setRateDraft(String(health.outboundGlobalRatePerMin || 20));
  }, [health.outboundGlobalRatePerMin]);

  useEffect(() => {
    if (pairingShown || health.state === "CONNECTED") {
      setPairingHold(false);
      return;
    }
    // Worker finished the link command with ERROR — surface it (was silent).
    if (
      pairingHold &&
      !awaitingWorker &&
      health.state === "ERROR"
    ) {
      setPairingHold(false);
      setPairError(ib.pairFailed);
    }
  }, [pairingShown, health.state, pairingHold, awaitingWorker, ib.pairFailed]);

  function applyKillSwitch(enabled: boolean) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("enabled", enabled ? "true" : "false");
      if (enabled && reason.trim()) fd.set("reason", reason.trim());
      const result = await adminSetOutboundKillSwitchAction(fd);
      if (!result.ok) {
        toast.error(ib.killSwitchError);
        return;
      }
      toast.success(enabled ? ib.killEngageDone : ib.killResumeDone);
      setConfirmKill(false);
      setConfirmResume(false);
      setReason("");
      router.refresh();
    });
  }

  function saveRate() {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("perMin", rateDraft);
      const result = await adminSetOutboundGlobalRateAction(fd);
      if (!result.ok) {
        toast.error(ib.rateLimitSaveError);
        return;
      }
      toast.success(ib.rateLimitSaved);
      router.refresh();
    });
  }

  async function testMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      toast.success(ib.voiceMicTestOk);
    } catch (err) {
      toast.error(micErrorMessage(classifyMicError(err), ib));
    }
  }

  useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement;
      const id = window.setTimeout(() => closeRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
    if (triggerRef.current instanceof HTMLElement) triggerRef.current.focus();
    triggerRef.current = null;
  }, [open]);

  // The worker writes the code/QR back asynchronously — poll while waiting.
  useEffect(() => {
    if (!open || !(awaitingWorker || pairingHold || pairingShown || reconnecting || loggingOut)) return;
    const id = window.setInterval(() => router.refresh(), 3000);
    return () => window.clearInterval(id);
  }, [open, awaitingWorker, pairingHold, pairingShown, reconnecting, loggingOut, router]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const label =
    health.outboundKillSwitch
      ? ib.killActivePill
      : state === "connected"
        ? ib.connConnected
        : state === "outbound-off"
          ? ib.connOutboundOff
          : showOpsPanel && state === "reconnecting"
            ? ib.connReconnecting
            : ib.connDisconnected;

  // Client-only age — SSR Date.now() vs client caused hydration "1 Issue"
  const [heartbeatAgeS, setHeartbeatAgeS] = useState<number | null>(null);
  useEffect(() => {
    if (!health.lastHeartbeatAt) {
      setHeartbeatAgeS(null);
      return;
    }
    const tick = () => {
      setHeartbeatAgeS(
        Math.max(
          0,
          Math.round(
            (Date.now() - new Date(health.lastHeartbeatAt!).getTime()) / 1000
          )
        )
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [health.lastHeartbeatAt]);

  return (
    <>
      <button
        type="button"
        className={cn("rad-conn", `s-${state}`)}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className="rad-cd" aria-hidden />
        <span>{label}</span>
        <ChevronDown width={14} height={14} strokeWidth={1.5} aria-hidden />
      </button>

      <div className={cn("rad-sheet", open && "rad-on")} role="dialog" aria-modal="true" aria-labelledby="rad-sh-t">
        <div className="rad-scr" onClick={() => setOpen(false)} />
        <div className="rad-pn">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 id="rad-sh-t">{ib.connSheetTitle}</h2>
            <button ref={closeRef} type="button" className="rad-ib" aria-label={ib.connSheetClose} onClick={() => setOpen(false)}>
              <X width={18} height={18} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          <div className={cn("rad-conn", `s-${state}`)} style={{ alignSelf: "flex-start", cursor: "default" }}>
            <span className="rad-cd" aria-hidden />
            {label}
          </div>
          <p>
            {health.outboundKillSwitch
              ? ib.killSheetBody
              : showOpsPanel && state === "connected"
                ? ib.connSheetConnectedBody
                : showOpsPanel && state === "outbound-off"
                  ? ib.connSheetOutboundOffBody
                  : showOpsPanel
                    ? ib.connSheetReconnectingBody
                    : ib.connSheetDisconnectedBody}
          </p>

          {health.outboundKillSwitch ? (
            <div className="rad-bn rad-err" role="alert" style={{ marginBlock: 8 }}>
              <OctagonX width={18} height={18} strokeWidth={1.5} aria-hidden />
              <KillSwitchBannerText
                ib={ib}
                locale={locale}
                by={health.outboundKillSwitchBy}
                at={health.outboundKillSwitchAt}
                reason={health.outboundKillSwitchReason}
              />
            </div>
          ) : null}

          {showOpsPanel ? (
            <>
              <div className="rad-stl">
                <div>
                  <i>١</i>
                  {heartbeatAgeS === null
                    ? "—"
                    : ib.connSheetHeartbeatLabel.replace("{s}", String(heartbeatAgeS))}
                </div>
                <div>
                  <i>٢</i>
                  {ib.connSheetLinkedNumberLabel}
                </div>
              </div>
              {readOnly ? null : (<>
              <button
                type="button"
                className="rad-btn rad-gh"
                disabled={pending || loggingOut}
                onClick={() => setConfirmLogout(true)}
              >
                {loggingOut ? (
                  <span className="rad-spin">
                    <LoaderCircle width={16} height={16} strokeWidth={1.5} aria-hidden />
                  </span>
                ) : (
                  <Unlink width={16} height={16} strokeWidth={1.5} aria-hidden />
                )}
                {ib.connSheetDisconnectButton}
              </button>

              {health.outboundKillSwitch ? (
                <button
                  type="button"
                  className="rad-btn rad-pri"
                  disabled={pending}
                  onClick={() => setConfirmResume(true)}
                >
                  <OctagonX width={16} height={16} strokeWidth={1.5} aria-hidden />
                  {ib.killResumeLabel}
                </button>
              ) : (
                <button
                  type="button"
                  className="rad-btn rad-dng"
                  disabled={pending}
                  onClick={() => setConfirmKill(true)}
                >
                  <OctagonX width={16} height={16} strokeWidth={1.5} aria-hidden />
                  {ib.killEngageLabel}
                </button>
              )}

              <div className="rad-fld" style={{ marginBlockStart: 12 }}>
                <label htmlFor="wa-global-rate">{ib.rateLimitLabel}</label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    id="wa-global-rate"
                    type="number"
                    min={1}
                    max={120}
                    value={rateDraft}
                    onChange={(e) => setRateDraft(e.target.value)}
                    disabled={pending}
                    dir="ltr"
                  />
                  <button
                    type="button"
                    className="rad-btn rad-gh"
                    disabled={pending}
                    onClick={saveRate}
                  >
                    {ib.rateLimitSave}
                  </button>
                </div>
              </div>
              </>)}

              <button
                type="button"
                className="rad-btn rad-gh"
                style={{ marginBlockStart: 10 }}
                onClick={() => void testMic()}
              >
                <Mic width={16} height={16} strokeWidth={1.5} aria-hidden />
                {ib.voiceMicTest}
              </button>
            </>
          ) : (
            <>
              <div className="rad-stl">
                <div>
                  <i>١</i>
                  {ib.connSheetStep1}
                </div>
                <div>
                  <i>٢</i>
                  {ib.connSheetStep2}
                </div>
                <div>
                  <i>٣</i>
                  {ib.connSheetStep3}
                </div>
              </div>
              <button
                type="button"
                className="rad-btn rad-gh"
                disabled={pending || reconnecting}
                onClick={requestReconnect}
              >
                <RefreshCw width={16} height={16} strokeWidth={1.5} aria-hidden />
                {reconnecting ? ib.reconnectPending : ib.reconnectSaved}
              </button>
              <p style={{ fontSize: 12.5, color: "var(--rad-tx3)" }}>{ib.reconnectHint}</p>
              {readOnly ? null : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (phoneDigits.length >= 8 && !pending) requestPairing(false);
                }}
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div className="rad-fld">
                  <label htmlFor="wa-pair-phone">{ib.connSheetPhoneLabel}</label>
                  <input
                    id="wa-pair-phone"
                    type="text"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="off"
                    placeholder="+963 9XX XXX XXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={pending}
                  />
                </div>
                <button
                  type="submit"
                  className="rad-btn rad-pri"
                  disabled={pending || phoneDigits.length < 8}
                >
                  <KeyRound width={16} height={16} strokeWidth={1.5} aria-hidden />
                  {ib.connSheetShowQrButton}
                </button>
                <button
                  type="button"
                  className="rad-btn rad-gh"
                  disabled={pending || phoneDigits.length < 8}
                  onClick={() => requestPairing(true)}
                >
                  <QrCode width={16} height={16} strokeWidth={1.5} aria-hidden />
                  {ib.pairShowQr}
                </button>
              </form>
              )}

              {pairError ? (
                <p role="alert" style={{ color: "var(--rad-err)" }}>
                  {pairError}
                </p>
              ) : null}

              {health.state === "ERROR" && health.detailSafe ? (
                <div className="rad-bn rad-err" role="alert" style={{ margin: 0 }}>
                  <span>{health.detailSafe}</span>
                </div>
              ) : null}

              {(awaitingWorker || pairingHold) && !pairingShown ? (
                <div className="rad-bn rad-warn" role="status" style={{ margin: 0 }}>
                  <span className="rad-spin">
                    <LoaderCircle width={18} height={18} strokeWidth={1.5} aria-hidden />
                  </span>
                  <span>{ib.pairWaitingWorker}</span>
                </div>
              ) : null}

              {health.pairingCode ? (
                <div className="rad-pair-code" role="status">
                  <span>{ib.pairCodeLabel}</span>
                  <bdi dir="ltr" data-pairing-code>
                    {health.pairingCode}
                  </bdi>
                  <small>{ib.pairCodeHint}</small>
                </div>
              ) : null}

              {health.qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- data URL
                <img
                  data-pairing-qr
                  src={health.qrDataUrl}
                  alt={ib.pairShowQr}
                  width={220}
                  height={220}
                  className="rad-pair-qr"
                />
              ) : null}
            </>
          )}
          <p style={{ fontSize: 12.5, color: "var(--rad-tx3)" }}>{ib.connSheetNoSendNotice}</p>
        </div>
      </div>

      <Modal
        open={confirmKill}
        onClose={() => {
          setConfirmKill(false);
          setReason("");
        }}
        title={ib.killConfirmTitle}
        actions={
          <>
            <button
              type="button"
              className="rad-btn rad-gh"
              disabled={pending}
              onClick={() => {
                setConfirmKill(false);
                setReason("");
              }}
            >
              {ib.killCancel}
            </button>
            <button
              type="button"
              className="rad-btn rad-dng"
              disabled={pending}
              onClick={() => applyKillSwitch(true)}
            >
              {pending ? "…" : ib.killConfirmAction}
            </button>
          </>
        }
      >
        <p>{ib.killConfirmBody}</p>
        <div className="rad-fld" style={{ marginBlockStart: 12 }}>
          <label htmlFor="wa-kill-reason">{ib.killReasonLabel}</label>
          <textarea
            id="wa-kill-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={240}
            placeholder={ib.killReasonPlaceholder}
            style={{ resize: "none" }}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmResume}
        onClose={() => setConfirmResume(false)}
        onConfirm={() => applyKillSwitch(false)}
        title={ib.killResumeConfirmTitle}
        body={ib.killResumeConfirmBody}
        confirmLabel={ib.killResumeLabel}
        cancelLabel={ib.killCancel}
        pending={pending}
        destructive={false}
      />

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={requestLogout}
        title={ib.connSheetDisconnectConfirmTitle}
        body={ib.connSheetDisconnectConfirmBody}
        confirmLabel={ib.connSheetDisconnectButton}
        cancelLabel={ib.killCancel}
        pending={pending || loggingOut}
        destructive
      />
    </>
  );
}
