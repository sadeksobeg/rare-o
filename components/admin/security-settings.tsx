"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  confirmAdminTotpAction,
  disableAdminTotpAction,
  enrollAdminTotpAction,
} from "@/app/actions";
import { AdminSettingsCard } from "@/components/admin/settings-shell";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { Banner } from "@/components/ui/banner";
import { Pill } from "@/components/ui-kit/pill";

export function AdminSecuritySettings({
  email,
  totpEnabled,
  accountLabel = "Account",
  enabledLabel = "On",
  disabledLabel = "Off",
  enrollLabel = "Enable 2FA",
  resetLabel = "Reset 2FA",
  disableLabel = "Turn off 2FA",
  disableDoneLabel = "Two-factor authentication is off for this account.",
  cancelEnrollLabel = "Cancel",
  enrollHint = "Scan the QR in Google Authenticator, then enter the 6-digit code to confirm.",
  sectionTitle = "2FA",
}: {
  email: string;
  totpEnabled: boolean;
  accountLabel?: string;
  enabledLabel?: string;
  disabledLabel?: string;
  enrollLabel?: string;
  resetLabel?: string;
  disableLabel?: string;
  disableDoneLabel?: string;
  cancelEnrollLabel?: string;
  enrollHint?: string;
  sectionTitle?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [enroll, setEnroll] = useState<{
    otpauthUrl: string;
    secret: string;
    recoveryCodes: string[];
    qrDataUrl: string;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(totpEnabled);

  const beginEnroll = () => {
    setError(null);
    setMessage(null);
    start(async () => {
      const res = await enrollAdminTotpAction();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setEnabled(false);
      setEnroll(res);
      setMessage(enrollHint);
    });
  };

  const unlink = () => {
    setError(null);
    setMessage(null);
    start(async () => {
      const res = await disableAdminTotpAction();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setEnroll(null);
      setEnabled(false);
      setMessage(disableDoneLabel);
      router.refresh();
    });
  };

  const cancelEnroll = () => {
    setError(null);
    start(async () => {
      // Clear pending secret so a half-finished enroll cannot lock the account.
      const res = await disableAdminTotpAction();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setEnroll(null);
      setEnabled(false);
      setMessage(null);
      router.refresh();
    });
  };

  return (
    <AdminSettingsCard
      title={sectionTitle}
      action={
        <Pill tone={enabled ? "ok" : "no"}>
          {enabled ? enabledLabel : disabledLabel}
        </Pill>
      }
    >
      <p className="text-sm" style={{ color: "var(--rad-tx)" }}>
        {accountLabel}:{" "}
        <span dir="ltr" className="font-medium">
          {email}
        </span>
      </p>

      {!enroll ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" loading={pending} onClick={beginEnroll}>
            {!enabled ? enrollLabel : resetLabel}
          </Button>
          {enabled ? (
            <Button
              type="button"
              variant="quiet"
              loading={pending}
              onClick={unlink}
            >
              {disableLabel}
            </Button>
          ) : null}
        </div>
      ) : null}

      {enroll ? (
        <div className="space-y-4 text-sm">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enroll.qrDataUrl}
              alt="TOTP QR code"
              width={200}
              height={200}
              className="rounded-[12px] border border-[color:var(--rad-bd)] bg-white p-2"
            />
            <p className="max-w-xs" style={{ color: "var(--rad-tx2)" }}>
              {enrollHint}
            </p>
          </div>

          <div>
            <p className="mb-1 font-medium" style={{ color: "var(--rad-tx)" }}>
              Manual secret (base32)
            </p>
            <code
              dir="ltr"
              className="block break-all rounded-[11px] px-3 py-2 font-mono text-xs"
              style={{ background: "var(--rad-surface3)", color: "var(--rad-tx)" }}
            >
              {enroll.secret}
            </code>
          </div>

          <div>
            <p className="mb-1 font-medium" style={{ color: "var(--rad-tx)" }}>
              Recovery codes (save once)
            </p>
            <ul
              className="grid gap-1 rounded-[11px] border p-3 font-mono text-xs sm:grid-cols-2"
              style={{ borderColor: "var(--rad-bd)", background: "var(--rad-surface3)" }}
            >
              {enroll.recoveryCodes.map((c) => (
                <li key={c} dir="ltr">
                  {c}
                </li>
              ))}
            </ul>
          </div>

          <form
            action={async (fd) => {
              setError(null);
              const res = await confirmAdminTotpAction(null, fd);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              setMessage("2FA enabled. Sign in again with your authenticator.");
              setEnroll(null);
              setEnabled(true);
              router.refresh();
            }}
            className="space-y-3"
          >
            <TextField
              name="totpCode"
              label="Authenticator code"
              required
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              pattern="[0-9 ]*"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Confirm enrollment</Button>
              <Button
                type="button"
                variant="quiet"
                loading={pending}
                onClick={cancelEnroll}
              >
                {cancelEnrollLabel}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {message ? <Banner tone="success">{message}</Banner> : null}
      {error ? (
        <Banner tone="danger" alert>
          {error}
        </Banner>
      ) : null}
    </AdminSettingsCard>
  );
}
