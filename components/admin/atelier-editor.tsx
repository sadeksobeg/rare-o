"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  CopyPlus,
  Rocket,
  Lock,
  LockOpen,
  RotateCcw,
} from "lucide-react";
import { OudSpecsFields } from "@/components/admin/oud-specs-fields";
import {
  cloneAtelierPresentationAction,
  publishAtelierPresentationAction,
  resetAtelierClientAcceptanceAction,
  revokeAtelierPresentationAction,
  saveAtelierPresentationAction,
  unlockAtelierPresentationAction,
} from "@/app/atelier-actions";
import type { SuggestEnLabels } from "@/components/admin/suggest-en";
import type { OudSpecsFormValues } from "@/lib/catalog/oud-specs";
import type {
  AtelierJourneyStage,
  AtelierLocaleLine,
  AtelierPartNote,
} from "@/lib/atelier/types";
import { JOURNEY_STAGE_IDS } from "@/lib/atelier/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export type AtelierEditorModel = {
  id: string;
  publicToken: string;
  pageUrl: string;
  status: string;
  clientTitleAr: string;
  clientTitleEn: string;
  clientNameAr: string;
  clientNameEn: string;
  orderReference: string;
  approvedAt: string;
  deliveryEtaAt: string;
  craftsmanNameAr: string;
  craftsmanNameEn: string;
  modelNameAr: string;
  modelNameEn: string;
  modelNumber: string;
  workshopNoteAr: string;
  workshopNoteEn: string;
  requestedItems: AtelierLocaleLine[];
  journey: AtelierJourneyStage[];
  partNotes: Record<string, AtelierPartNote>;
  agreementAr: string;
  agreementEn: string;
  paymentTermsAr: string;
  paymentTermsEn: string;
  deliveryTermsAr: string;
  deliveryTermsEn: string;
  sealTextAr: string;
  sealTextEn: string;
  thanksAr: string;
  thanksEn: string;
  priceUsd: number;
  whatsappE164: string;
  linkExpiresAt: string;
  faceWoodPending: boolean;
  returnsExcluded: boolean;
  heroImagePath: string;
  sideImagePath: string;
  specsVersion: number;
  clientAcceptedAt: string | null;
  clientAcceptedName: string;
  clientAcceptedSpecsVersion: number | null;
  viewCount: number;
  firstViewedAt: string | null;
  lastViewedAt: string | null;
  revokedAt: string | null;
  liveMissing: string[];
  oudForm: OudSpecsFormValues;
};

function Field({
  label,
  name,
  defaultValue,
  multiline,
  dir,
  hint,
}: {
  label: string;
  name: string;
  defaultValue: string;
  multiline?: boolean;
  dir?: string;
  hint?: string;
}) {
  const cls =
    "w-full rounded-[10px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] px-3 py-2.5 text-sm";
  return (
    <label className="block space-y-1.5">
      <span className="text-xs text-[color:var(--rad-muted)]">{label}</span>
      {multiline ? (
        <textarea
          name={name}
          defaultValue={defaultValue}
          rows={4}
          className={cls}
          dir={dir}
        />
      ) : (
        <input
          name={name}
          defaultValue={defaultValue}
          className={cls}
          dir={dir}
        />
      )}
      {hint ? <span className="block text-[11px] text-[color:var(--rad-muted)]">{hint}</span> : null}
    </label>
  );
}

const PART_IDS = [
  { id: "face", ar: "صدر ووردة", en: "Face & rose" },
  { id: "bowl", ar: "مقعر", en: "Bowl" },
  { id: "neck", ar: "زند", en: "Neck" },
  { id: "head", ar: "بيت مفاتيح", en: "Pegbox" },
  { id: "strings", ar: "أوتار", en: "Strings" },
  { id: "bridge", ar: "فرس", en: "Bridge" },
] as const;

const LIVE_FIELD_LABELS: Record<string, { ar: string; en: string }> = {
  clientTitleAr: { ar: "اللقب · عربي", en: "Title · AR" },
  clientNameAr: { ar: "اسم العميل · عربي", en: "Client name · AR" },
  clientNameEn: { ar: "اسم العميل · إنجليزي", en: "Client name · EN" },
  orderReference: { ar: "رقم الطلب", en: "Order reference" },
  approvedAt: { ar: "تاريخ الاعتماد", en: "Approved at" },
};

function formatAtelierErr(code: string, ar: boolean): string {
  if (code.startsWith("LIVE_MISSING:")) {
    const keys = code.slice("LIVE_MISSING:".length).split(",").filter(Boolean);
    const labels = keys.map(
      (k) => LIVE_FIELD_LABELS[k]?.[ar ? "ar" : "en"] ?? k
    );
    return ar
      ? `لا يمكن النشر — أكمل: ${labels.join("، ")}`
      : `Cannot publish — complete: ${labels.join(", ")}`;
  }
  if (code === "REVOKED_ROTATE_REQUIRED") {
    return ar
      ? "الرابط مُلغى — أنشئ رابطاً جديداً (تدوير) أو فك القفل للمسودة أولاً."
      : "Link revoked — rotate the secret URL or unlock to draft first.";
  }
  return code;
}

export function AtelierEditor({
  row,
  formLabels,
  translate,
  locale,
}: {
  row: AtelierEditorModel;
  formLabels: Dictionary["adminUi"]["form"];
  translate: SuggestEnLabels;
  locale: Locale;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pageUrl, setPageUrl] = useState(row.pageUrl);
  const [copied, setCopied] = useState(false);
  const [itemsJson, setItemsJson] = useState(
    JSON.stringify(row.requestedItems.length ? row.requestedItems : [], null, 2)
  );
  const [status, setStatus] = useState(row.status);
  const [revokedAt, setRevokedAt] = useState(row.revokedAt);
  const [clientAcceptedAt, setClientAcceptedAt] = useState(row.clientAcceptedAt);
  const [clientAcceptedName, setClientAcceptedName] = useState(
    row.clientAcceptedName
  );
  const [clientAcceptedSpecsVersion, setClientAcceptedSpecsVersion] = useState(
    row.clientAcceptedSpecsVersion
  );

  const onSubmit = (formData: FormData) => {
    setMsg(null);
    setErr(null);
    formData.set("requestedItemsJson", itemsJson);
    start(async () => {
      const res = await saveAtelierPresentationAction(formData);
      if (!res.ok) {
        setErr(formatAtelierErr(res.error, ar));
        return;
      }
      if (res.pageUrl) setPageUrl(res.pageUrl);
      const nextStatus = String(formData.get("status") ?? status);
      if (nextStatus === "draft" || nextStatus === "live" || nextStatus === "archived") {
        setStatus(nextStatus);
      }
      setMsg(ar ? "حُفظ ملف الصناعة." : "Dossier saved.");
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setErr(ar ? "تعذّر النسخ" : "Copy failed");
    }
  };

  const clone = () => {
    setMsg(null);
    setErr(null);
    start(async () => {
      const res = await cloneAtelierPresentationAction(row.id);
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setMsg(ar ? "نُسخت كصفحة جديدة — جارٍ فتحها…" : "Duplicated as a new page — opening it…");
      if (res.id) router.push(`/admin/atelier/${res.id}`);
    });
  };

  const revoke = () => {
    if (
      !window.confirm(
        ar ? "إلغاء الرابط فوراً وأرشفة العرض؟" : "Revoke the link now and archive?"
      )
    ) {
      return;
    }
    setMsg(null);
    setErr(null);
    start(async () => {
      const res = await revokeAtelierPresentationAction(row.id);
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setMsg(ar ? "قُفل الرابط وأُرشف العرض." : "Link locked and dossier archived.");
      setStatus("archived");
      setRevokedAt(new Date().toISOString().slice(0, 10));
    });
  };

  const publishLive = () => {
    if (row.liveMissing.length) {
      setErr(formatAtelierErr(`LIVE_MISSING:${row.liveMissing.join(",")}`, ar));
      return;
    }
    if (
      !window.confirm(
        ar
          ? "نشر الرابط الحي للعميل الآن؟"
          : "Publish the live client link now?"
      )
    ) {
      return;
    }
    setMsg(null);
    setErr(null);
    start(async () => {
      const res = await publishAtelierPresentationAction(row.id);
      if (!res.ok) {
        setErr(formatAtelierErr(res.error, ar));
        return;
      }
      setStatus("live");
      setRevokedAt(null);
      if (res.pageUrl) setPageUrl(res.pageUrl);
      setMsg(ar ? "العرض حي الآن." : "Dossier is live.");
    });
  };

  const unlockDraft = () => {
    if (
      !window.confirm(
        ar
          ? "فتح القفل والعودة لمسودة قابلة للتحرير؟"
          : "Unlock and return to an editable draft?"
      )
    ) {
      return;
    }
    setMsg(null);
    setErr(null);
    start(async () => {
      const res = await unlockAtelierPresentationAction(row.id);
      if (!res.ok) {
        setErr(formatAtelierErr(res.error, ar));
        return;
      }
      setStatus("draft");
      setRevokedAt(null);
      if (res.pageUrl) setPageUrl(res.pageUrl);
      setMsg(ar ? "أُعيد كمسودة — الرابط صالح للمعاينة." : "Restored to draft — preview link works.");
    });
  };

  const resetClientAccept = () => {
    if (
      !window.confirm(
        ar
          ? "إعادة ضبط تأكيد العميل؟ سيظهر زر التأكيد مجدداً على الرابط الحي."
          : "Reset client confirmation? The Confirm button will show again on the live link."
      )
    ) {
      return;
    }
    setMsg(null);
    setErr(null);
    start(async () => {
      const res = await resetAtelierClientAcceptanceAction(row.id);
      if (!res.ok) {
        setErr(formatAtelierErr(res.error, ar));
        return;
      }
      setClientAcceptedAt(null);
      setClientAcceptedName("");
      setClientAcceptedSpecsVersion(null);
      setMsg(
        ar
          ? "أُعيد ضبط تأكيد العميل — زر التأكيد متاح مجدداً."
          : "Client confirmation reset — Confirm is available again."
      );
    });
  };

  const journeyById = Object.fromEntries(row.journey.map((j) => [j.id, j]));
  const isLive = status === "live" && !revokedAt;
  const isLocked = Boolean(revokedAt) || status === "archived";
  const clientAcceptedForVersion =
    Boolean(clientAcceptedAt) &&
    clientAcceptedSpecsVersion === row.specsVersion;

  return (
    <form action={onSubmit} className="space-y-8" encType="multipart/form-data">
      <input type="hidden" name="id" value={row.id} />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={publishLive}
          disabled={pending || isLive || row.liveMissing.length > 0}
          className="rad-btn rad-pri inline-flex items-center gap-1.5"
          title={
            row.liveMissing.length
              ? ar
                ? "أكمل بوابات النشر أولاً"
                : "Complete live gates first"
              : undefined
          }
        >
          <Rocket className="size-4" strokeWidth={1.5} />
          {ar ? "نشر حي" : "Publish live"}
        </button>
        <button
          type="button"
          onClick={revoke}
          disabled={pending || isLocked}
          className="rad-btn rad-gh inline-flex items-center gap-1.5 text-[color:var(--danger)]"
        >
          <Lock className="size-4" strokeWidth={1.5} />
          {ar ? "قفل / إلغاء الرابط" : "Lock / revoke link"}
        </button>
        <button
          type="button"
          onClick={unlockDraft}
          disabled={pending || !isLocked}
          className="rad-btn rad-gh inline-flex items-center gap-1.5"
        >
          <LockOpen className="size-4" strokeWidth={1.5} />
          {ar ? "فك القفل → مسودة" : "Unlock to draft"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] p-3">
        <bdi dir="ltr" className="min-w-0 flex-1 truncate text-sm">
          {pageUrl}
        </bdi>
        <button
          type="button"
          onClick={copyLink}
          className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5"
        >
          {copied ? <Check className="size-4" strokeWidth={1.5} /> : <Copy className="size-4" strokeWidth={1.5} />}
          {ar ? "نسخ الرابط" : "Copy link"}
        </button>
        <a
          href={`${pageUrl}?preview=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5"
        >
          <ExternalLink className="size-4" strokeWidth={1.5} />
          {ar ? "معاينة" : "Preview"}
        </a>
        <button
          type="button"
          onClick={clone}
          disabled={pending}
          className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5"
        >
          <CopyPlus className="size-4" strokeWidth={1.5} />
          {ar ? "نسخ كصفحة جديدة" : "Duplicate as new page"}
        </button>
      </div>

      <div className="grid gap-3 rounded-[12px] border border-[color:var(--rad-bd)] p-4 text-sm sm:grid-cols-2">
        <p>
          {ar ? "إصدار المواصفات" : "Specs version"}:{" "}
          <bdi dir="ltr">{row.specsVersion}</bdi>
        </p>
        <p>
          {ar ? "فتحات الرابط" : "Views"}: <bdi dir="ltr">{row.viewCount}</bdi>
          {row.firstViewedAt ? (
            <>
              {" "}
              · {ar ? "أول" : "first"} <bdi dir="ltr">{row.firstViewedAt}</bdi>
            </>
          ) : null}
        </p>
        <p className="sm:col-span-2 flex flex-wrap items-center gap-2">
          <span>
            {ar ? "اعتماد العميل" : "Client accept"}:{" "}
            {clientAcceptedForVersion
              ? `${clientAcceptedName || "—"} · ${clientAcceptedAt}`
              : ar
                ? "غير معتمد لهذا الإصدار"
                : "Not accepted for this version"}
          </span>
          <button
            type="button"
            onClick={resetClientAccept}
            disabled={pending || !clientAcceptedForVersion}
            className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5"
            title={
              ar
                ? "إعادة ضبط التأكيد الخاطئ أو التجريبي"
                : "Reset accidental or test confirmation"
            }
          >
            <RotateCcw className="size-3.5" strokeWidth={1.5} />
            {ar ? "إعادة ضبط التأكيد" : "Reset confirmation"}
          </button>
        </p>
        <p>
          {ar ? "الحالة الحالية" : "Current status"}:{" "}
          <strong>
            {isLive
              ? ar
                ? "حي"
                : "Live"
              : isLocked
                ? ar
                  ? "مقفول / مؤرشف"
                  : "Locked / archived"
                : ar
                  ? "مسودة"
                  : "Draft"}
          </strong>
        </p>
        {revokedAt ? (
          <p className="text-[color:var(--danger)]">
            {ar ? "قُفل في" : "Locked at"}: <bdi dir="ltr">{revokedAt}</bdi>
          </p>
        ) : null}
        {row.liveMissing.length ? (
          <p className="sm:col-span-2 text-[color:var(--warn)]">
            {ar ? "قبل النشر المباشر يلزم:" : "Before going live, required:"}{" "}
            {row.liveMissing.join(", ")}
          </p>
        ) : (
          <p className="sm:col-span-2 text-[color:var(--ok)]">
            {ar ? "بوابات النشر مكتملة." : "Live gates satisfied."}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs text-[color:var(--rad-muted)]">
            {ar ? "الحالة" : "Status"}
          </span>
          <select
            name="status"
            defaultValue={status}
            className="w-full rounded-[10px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] px-3 py-2.5 text-sm"
          >
            <option value="draft">{ar ? "مسودة" : "Draft"}</option>
            <option value="live">{ar ? "حي (رابط سري)" : "Live (secret link)"}</option>
            <option value="archived">{ar ? "مؤرشف" : "Archived"}</option>
          </select>
        </label>
        <Field
          label={ar ? "رقم الطلب" : "Order reference"}
          name="orderReference"
          defaultValue={row.orderReference}
          dir="ltr"
        />
        <Field
          label={ar ? "اللقب · عربي" : "Title · AR"}
          name="clientTitleAr"
          defaultValue={row.clientTitleAr}
          hint={ar ? "إلزامي للنشر" : "Required for live"}
        />
        <Field
          label={ar ? "اللقب · إنجليزي" : "Title · EN"}
          name="clientTitleEn"
          defaultValue={row.clientTitleEn}
          dir="ltr"
        />
        <Field
          label={ar ? "اسم العميل · عربي" : "Client name · AR"}
          name="clientNameAr"
          defaultValue={row.clientNameAr}
        />
        <Field
          label={ar ? "اسم العميل · إنجليزي (يدوي)" : "Client name · EN (manual)"}
          name="clientNameEn"
          defaultValue={row.clientNameEn}
          dir="ltr"
          hint={ar ? "لا ترجمة آلية — إلزامي للنشر" : "No auto-translate — required for live"}
        />
        <Field
          label={ar ? "تاريخ الاعتماد" : "Approved at"}
          name="approvedAt"
          defaultValue={row.approvedAt}
          dir="ltr"
          hint="YYYY-MM-DD"
        />
        <Field
          label={ar ? "موعد التسليم المتوقع" : "Expected delivery"}
          name="deliveryEtaAt"
          defaultValue={row.deliveryEtaAt}
          dir="ltr"
          hint="YYYY-MM-DD"
        />
        <Field
          label={ar ? "اسم الأسطى · عربي" : "Craftsman · AR"}
          name="craftsmanNameAr"
          defaultValue={row.craftsmanNameAr}
        />
        <Field
          label={ar ? "اسم الأسطى · إنجليزي" : "Craftsman · EN"}
          name="craftsmanNameEn"
          defaultValue={row.craftsmanNameEn}
          dir="ltr"
        />
        <Field
          label={ar ? "اسم الموديل · عربي" : "Model · AR"}
          name="modelNameAr"
          defaultValue={row.modelNameAr}
        />
        <Field
          label={ar ? "اسم الموديل · إنجليزي" : "Model · EN"}
          name="modelNameEn"
          defaultValue={row.modelNameEn}
          dir="ltr"
        />
        <Field
          label={ar ? "رقم الموديل" : "Model number"}
          name="modelNumber"
          defaultValue={row.modelNumber}
          dir="ltr"
        />
        <Field
          label={ar ? "السعر (USD)" : "Price (USD)"}
          name="priceUsd"
          defaultValue={String(row.priceUsd)}
          dir="ltr"
        />
        <Field
          label={ar ? "واتساب CTA (أرقام فقط)" : "WhatsApp CTA (digits only)"}
          name="whatsappE164"
          defaultValue={row.whatsappE164}
          dir="ltr"
          hint={ar ? "فارغ = رقم المنصة — أكّد مع المالك" : "Empty = platform number — confirm with owner"}
        />
        <Field
          label={ar ? "انتهاء صلاحية الرابط" : "Link expires"}
          name="linkExpiresAt"
          defaultValue={row.linkExpiresAt}
          dir="ltr"
          hint="YYYY-MM-DD — empty = no expiry"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={ar ? "ملاحظة الورشة · عربي" : "Workshop note · AR"}
          name="workshopNoteAr"
          defaultValue={row.workshopNoteAr}
          multiline
        />
        <Field
          label={ar ? "ملاحظة الورشة · إنجليزي" : "Workshop note · EN"}
          name="workshopNoteEn"
          defaultValue={row.workshopNoteEn}
          multiline
          dir="ltr"
        />
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs text-[color:var(--rad-muted)]">
          {ar ? "ما طلبتَه (JSON: [{ar,en},…])" : "Requested items (JSON: [{ar,en},…])"}
        </span>
        <textarea
          value={itemsJson}
          onChange={(e) => setItemsJson(e.target.value)}
          rows={8}
          dir="ltr"
          className="w-full rounded-[10px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] px-3 py-2.5 font-mono text-xs"
        />
      </label>

      <fieldset className="space-y-3 rounded-[12px] border border-[color:var(--rad-bd)] p-4">
        <legend className="px-1 text-sm font-medium">
          {ar ? "رحلة الصنع" : "Build journey"}
        </legend>
        {JOURNEY_STAGE_IDS.map((id) => {
          const st = journeyById[id];
          return (
            <div key={id} className="grid gap-2 border-b border-[color:var(--rad-bd)] pb-3 sm:grid-cols-2">
              <p className="sm:col-span-2 text-xs text-[color:var(--rad-muted)]">
                <bdi dir="ltr">{id}</bdi>
              </p>
              <Field
                label={ar ? "عنوان · عربي" : "Title · AR"}
                name={`journey_${id}_titleAr`}
                defaultValue={st?.titleAr ?? ""}
              />
              <Field
                label={ar ? "عنوان · إنجليزي" : "Title · EN"}
                name={`journey_${id}_titleEn`}
                defaultValue={st?.titleEn ?? ""}
                dir="ltr"
              />
              <Field
                label={ar ? "ملاحظة · عربي" : "Note · AR"}
                name={`journey_${id}_noteAr`}
                defaultValue={st?.noteAr ?? ""}
              />
              <Field
                label={ar ? "ملاحظة · إنجليزي" : "Note · EN"}
                name={`journey_${id}_noteEn`}
                defaultValue={st?.noteEn ?? ""}
                dir="ltr"
              />
              <Field
                label={ar ? "تاريخ متوقع" : "ETA"}
                name={`journey_${id}_etaAt`}
                defaultValue={st?.etaAt ?? ""}
                dir="ltr"
              />
              <label className="block space-y-1.5">
                <span className="text-xs text-[color:var(--rad-muted)]">
                  {ar ? "الحالة" : "Status"}
                </span>
                <select
                  name={`journey_${id}_status`}
                  defaultValue={st?.status ?? "upcoming"}
                  className="w-full rounded-[10px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] px-3 py-2.5 text-sm"
                >
                  <option value="upcoming">{ar ? "قادم" : "Upcoming"}</option>
                  <option value="active">{ar ? "جارٍ" : "In progress"}</option>
                  <option value="done">{ar ? "مكتمل" : "Done"}</option>
                </select>
              </label>
            </div>
          );
        })}
      </fieldset>

      <fieldset className="space-y-3 rounded-[12px] border border-[color:var(--rad-bd)] p-4">
        <legend className="px-1 text-sm font-medium">
          {ar ? "أثر الصوت للأجزاء" : "Part sound notes"}
        </legend>
        {PART_IDS.map((p) => (
          <div key={p.id} className="grid gap-2 sm:grid-cols-2">
            <Field
              label={`${ar ? p.ar : p.en} · AR`}
              name={`part_${p.id}_soundAr`}
              defaultValue={row.partNotes[p.id]?.soundAr ?? ""}
            />
            <Field
              label={`${ar ? p.ar : p.en} · EN`}
              name={`part_${p.id}_soundEn`}
              defaultValue={row.partNotes[p.id]?.soundEn ?? ""}
              dir="ltr"
            />
          </div>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={ar ? "نص الاتفاق · عربي (للمراجعة القانونية)" : "Agreement · AR (legal review)"}
          name="agreementAr"
          defaultValue={row.agreementAr}
          multiline
        />
        <Field
          label={ar ? "نص الاتفاق · إنجليزي" : "Agreement · EN"}
          name="agreementEn"
          defaultValue={row.agreementEn}
          multiline
          dir="ltr"
        />
        <Field
          label={ar ? "شروط الدفع · عربي" : "Payment terms · AR"}
          name="paymentTermsAr"
          defaultValue={row.paymentTermsAr}
          multiline
        />
        <Field
          label={ar ? "شروط الدفع · إنجليزي" : "Payment terms · EN"}
          name="paymentTermsEn"
          defaultValue={row.paymentTermsEn}
          multiline
          dir="ltr"
        />
        <Field
          label={ar ? "شروط التسليم · عربي" : "Delivery terms · AR"}
          name="deliveryTermsAr"
          defaultValue={row.deliveryTermsAr}
          multiline
        />
        <Field
          label={ar ? "شروط التسليم · إنجليزي" : "Delivery terms · EN"}
          name="deliveryTermsEn"
          defaultValue={row.deliveryTermsEn}
          multiline
          dir="ltr"
        />
        <Field
          label={ar ? "نص الختم · عربي" : "Seal · AR"}
          name="sealTextAr"
          defaultValue={row.sealTextAr}
        />
        <Field
          label={ar ? "نص الختم · إنجليزي" : "Seal · EN"}
          name="sealTextEn"
          defaultValue={row.sealTextEn}
          dir="ltr"
        />
        <Field
          label={ar ? "شكر الخاتمة · عربي" : "Thanks · AR"}
          name="thanksAr"
          defaultValue={row.thanksAr}
        />
        <Field
          label={ar ? "شكر الخاتمة · إنجليزي" : "Thanks · EN"}
          name="thanksEn"
          defaultValue={row.thanksEn}
          dir="ltr"
        />
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            name="faceWoodPending"
            value="1"
            defaultChecked={row.faceWoodPending}
          />
          {ar ? "خشب الوجه قيد التأكيد" : "Face wood pending confirmation"}
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            name="returnsExcluded"
            value="1"
            defaultChecked={row.returnsExcluded}
          />
          {ar ? "returnsExcluded (خط أساس v1.0)" : "returnsExcluded (baseline v1.0)"}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs text-[color:var(--rad-muted)]">
            {ar ? "صورة الوجه (محراب)" : "Face photo (niche)"}
          </span>
          {row.heroImagePath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.heroImagePath}
              alt=""
              className="mb-2 h-36 w-full rounded-[10px] border border-[color:var(--rad-bd)] object-contain bg-black/40"
            />
          ) : null}
          <input type="file" name="heroImage" accept="image/jpeg,image/png,image/webp" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs text-[color:var(--rad-muted)]">
            {ar ? "صورة الجانب" : "Side photo"}
          </span>
          {row.sideImagePath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.sideImagePath}
              alt=""
              className="mb-2 h-36 w-full rounded-[10px] border border-[color:var(--rad-bd)] object-contain bg-black/40"
            />
          ) : null}
          <input type="file" name="sideImage" accept="image/jpeg,image/png,image/webp" />
        </label>
      </div>

      <OudSpecsFields
        labels={formLabels}
        values={row.oudForm}
        translate={translate}
        locale={locale}
      />

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="rotateToken" value="1" />
        {ar
          ? "توليد رابط سري جديد (يُبطل الرابط القديم)"
          : "Rotate secret link (invalidates the old URL)"}
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="rad-btn rad-pri" disabled={pending}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
          ) : null}
          {ar ? "حفظ ملف الصناعة" : "Save dossier"}
        </button>
        {msg ? <p className="text-sm text-[color:var(--ok)]">{msg}</p> : null}
        {err ? <p className="text-sm text-[color:var(--danger)]">{err}</p> : null}
      </div>
    </form>
  );
}
