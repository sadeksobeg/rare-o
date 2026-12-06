"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  publishReturnPolicyDraftAction,
  restoreReturnPolicyBaselineAction,
  restoreReturnPolicyPreviousAction,
  saveProductReturnExceptionAction,
  saveReturnPolicyDraftAction,
  saveReturnReplyTemplateAction,
} from "@/app/returns-actions";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { Field } from "@/components/ui-kit/field";
import { detectBaselineWarnings } from "@/lib/returns/baseline";
import type { ReturnPolicyPayload } from "@/lib/returns/control-center";
import type { ReturnPolicyCopy, ReturnTierView } from "@/lib/returns/types";
import { formErrorClass } from "@/lib/ui/form-classes";
import { cn } from "@/lib/utils";

type TabId = "general" | "tiers" | "texts" | "products" | "sla" | "templates";

type ProductExceptionRow = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  retailPrice: number | null;
  status: string;
  returnsExcluded: boolean;
  returnCustomWindowDays: number | null;
};

type TemplateRow = {
  id: string;
  key: string;
  labelAr: string;
  labelEn: string;
  bodyAr: string;
  bodyEn: string;
  sortOrder: number;
  active: boolean;
  system: boolean;
};

const COPY_FIELDS = [
  ["introAr", "مقدمة عربية", "Intro AR"],
  ["introEn", "مقدمة إنجليزية", "Intro EN"],
  ["defectCoverAr", "التالف عربي", "Defect AR"],
  ["defectCoverEn", "التالف إنجليزي", "Defect EN"],
  ["changeOfMindAr", "تغيير الرأي عربي", "Change of mind AR"],
  ["changeOfMindEn", "تغيير الرأي إنجليزي", "Change of mind EN"],
  ["remedyAr", "العلاج عربي", "Remedy AR"],
  ["remedyEn", "العلاج إنجليزي", "Remedy EN"],
  ["conditionAr", "الحالة عربي", "Condition AR"],
  ["conditionEn", "الحالة إنجليزي", "Condition EN"],
  ["packagingAr", "التغليف عربي", "Packaging AR"],
  ["packagingEn", "التغليف إنجليزي", "Packaging EN"],
  ["accessoriesAr", "الملحقات عربي", "Accessories AR"],
  ["accessoriesEn", "الملحقات إنجليزي", "Accessories EN"],
  ["returnShippingAr", "شحن الإرجاع عربي", "Return shipping AR"],
  ["returnShippingEn", "شحن الإرجاع إنجليزي", "Return shipping EN"],
  ["responseSlaAr", "مهلة الرد عربي", "Response SLA AR"],
  ["responseSlaEn", "مهلة الرد إنجليزي", "Response SLA EN"],
  ["misuseAr", "سوء الاستخدام عربي", "Misuse AR"],
  ["misuseEn", "سوء الاستخدام إنجليزي", "Misuse EN"],
  ["expertAr", "الخبراء عربي", "Experts AR"],
  ["expertEn", "الخبراء إنجليزي", "Experts EN"],
  ["forceMajeureAr", "القوة القاهرة عربي", "Force majeure AR"],
  ["forceMajeureEn", "القوة القاهرة إنجليزي", "Force majeure EN"],
  ["noteAr", "ملاحظة عربية", "Note AR"],
  ["noteEn", "ملاحظة إنجليزية", "Note EN"],
] as const;

export function ReturnPolicyConfigForm({
  locale,
  canEdit,
  initial,
  hasPrevious,
  hasUnpublishedDraft,
  draftUpdatedAt,
  publishedAt,
  products,
  templates,
}: {
  locale: string;
  canEdit: boolean;
  initial: ReturnPolicyPayload;
  hasPrevious: boolean;
  hasUnpublishedDraft: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
  products: ProductExceptionRow[];
  templates: TemplateRow[];
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("general");
  const [warnReason, setWarnReason] = useState("");
  const [payload, setPayload] = useState<ReturnPolicyPayload>(initial);
  const [previewLang, setPreviewLang] = useState<"ar" | "en">("ar");

  const tabs = useMemo(
    () =>
      [
        { id: "general" as const, label: ar ? "عام" : "General" },
        { id: "tiers" as const, label: ar ? "الطبقات" : "Tiers" },
        { id: "texts" as const, label: ar ? "النصوص" : "Copy" },
        { id: "products" as const, label: ar ? "المنتجات" : "Products" },
        { id: "sla" as const, label: ar ? "المهل والتنبيهات" : "SLAs & alerts" },
        { id: "templates" as const, label: ar ? "قوالب الرد" : "Templates" },
      ] as const,
    [ar]
  );

  function patchCopy<K extends keyof ReturnPolicyCopy>(key: K, value: ReturnPolicyCopy[K]) {
    setPayload((p) => ({ ...p, copy: { ...p.copy, [key]: value } }));
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>, successMsg: string) {
    setError(null);
    setOk(null);
    start(async () => {
      const res = await action();
      if (!res.ok) setError(res.error || "ERROR");
      else {
        setOk(successMsg);
        router.refresh();
      }
    });
  }

  function saveDraft() {
    if (!canEdit) {
      setError("FORBIDDEN");
      return;
    }
    const warnings = detectBaselineWarnings({
      tiers: payload.tiers,
      copy: payload.copy,
      enabled: payload.enabled,
    });
    if (warnings.length && warnReason.trim().length < 3) {
      setError(
        ar
          ? "تحذير دون الخط الأساسي — اكتب سبباً (٣ أحرف+) ثم احفظ المسودة."
          : "Below-baseline warning — enter a reason (3+ chars) then save draft."
      );
      return;
    }
    run(
      () => saveReturnPolicyDraftAction(JSON.stringify(payload), warnReason.trim()),
      ar ? "حُفظت المسودة (غير منشورة للمتجر)." : "Draft saved (not live on storefront)."
    );
  }

  return (
    <div
      className="space-y-6"
      style={{
        ["--returns-purple" as string]: "var(--color-ro-purple, #c9a6e6)",
        ["--returns-champagne" as string]: "#d4af37",
        ["--returns-ivory" as string]: "var(--color-ro-ivory, #fffcf8)",
      }}
    >
      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}
      {ok ? (
        <p className="text-sm text-[color:var(--rad-ok,#86efac)]" role="status">
          {ok}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color:var(--returns-purple)]/30 bg-[color:var(--returns-ivory)]/5 p-4">
        <div className="space-y-1 text-sm text-[color:var(--rad-tx2)]">
          <p className="font-medium text-[color:var(--rad-tx)]">
            {ar ? "مركز تحكم الإرجاع" : "Returns Control Center"}
          </p>
          <p>
            {hasUnpublishedDraft
              ? ar
                ? "مسودة غير منشورة — المتجر ما زال على النسخة الحية."
                : "Unpublished draft — storefront still on live."
              : ar
                ? "المسودة مطابقة للمنشور (أو لا مسودة)."
                : "Draft matches live (or no draft)."}
          </p>
          <p className="text-xs">
            {publishedAt
              ? `${ar ? "آخر نشر" : "Last published"}: ${publishedAt}`
              : ar
                ? "لم يُنشَر بعد عبر مركز التحكم"
                : "Not yet published via Control Center"}
            {draftUpdatedAt
              ? ` · ${ar ? "مسودة" : "Draft"}: ${draftUpdatedAt}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" disabled={pending || !canEdit} onClick={saveDraft}>
            {ar ? "حفظ مسودة" : "Save draft"}
          </Button>
          <Button
            type="button"
            disabled={pending || !canEdit}
            onClick={() =>
              run(
                () => publishReturnPolicyDraftAction(),
                ar ? "نُشرت المسودة للمتجر." : "Draft published to storefront."
              )
            }
          >
            {ar ? "نشر" : "Publish"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={pending || !canEdit || !hasPrevious}
            onClick={() => {
              if (
                !window.confirm(
                  ar
                    ? "استعادة النسخة السابقة المنشورة؟ تُحفظ النسخة الحالية كمسودة."
                    : "Restore previous published version? Current live becomes draft."
                )
              ) {
                return;
              }
              run(
                () => restoreReturnPolicyPreviousAction(),
                ar ? "استُعيدت النسخة السابقة." : "Previous version restored."
              );
            }}
          >
            {ar ? "استعادة السابقة" : "Restore previous"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={pending || !canEdit}
            onClick={() => {
              if (
                !window.confirm(
                  ar
                    ? "استعادة الافتراضي v1.0؟ سيُنشَر الخط الأساسي بعد حفظه كمسودة."
                    : "Restore baseline v1.0? It will be drafted then published."
                )
              ) {
                return;
              }
              run(
                () => restoreReturnPolicyBaselineAction(),
                ar ? "أُعيد الخط الأساسي v1.0." : "Baseline v1.0 restored."
              );
            }}
          >
            {ar ? "خط أساسي v1.0" : "Baseline v1.0"}
          </Button>
        </div>
      </div>

      {!canEdit ? (
        <p className="rounded-lg border border-[color:var(--rad-warn,#fbbf24)]/40 bg-[color:var(--rad-warn,#fbbf24)]/10 px-3 py-2 text-sm">
          {ar
            ? "عرض فقط — الدعم الفني لا يعدّل السياسة أو القوالب أو الاستثناءات."
            : "View only — support cannot edit policy, templates, or exceptions."}
        </p>
      ) : null}

      <TextField
        name="baselineWarnReason"
        label={ar ? "سبب تجاوز الخط الأساسي (إن وُجد تحذير)" : "Reason when below baseline (if warned)"}
        dense
        value={warnReason}
        onChange={(e) => setWarnReason(e.target.value)}
        disabled={!canEdit}
      />

      <div className="flex flex-wrap gap-2 border-b border-[color:var(--rad-bd)] pb-2" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={cn(
              "min-h-11 rounded-full border px-3 py-2 text-sm",
              tab === t.id
                ? "border-[color:var(--returns-champagne)] bg-[color:var(--returns-champagne)]/15 text-[color:var(--rad-tx)]"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
            )}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "general" ? (
        <section className="space-y-4" role="tabpanel">
          <aside className="rounded-lg border border-[color:var(--rad-bd)] p-4 text-sm text-[color:var(--rad-tx2)]" role="note">
            {ar
              ? "كل تعديل يُحفظ كمسودة أولاً. المتجر يرى القيم بعد «نشر» فقط."
              : "Every edit is draft-first. The storefront sees values only after Publish."}
          </aside>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={payload.enabled}
              disabled={!canEdit}
              onChange={(e) => setPayload((p) => ({ ...p, enabled: e.target.checked }))}
            />
            {ar ? "تفعيل سياسة الإرجاع في المتجر" : "Enable return policy on the storefront"}
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={payload.showOnPdp}
              disabled={!canEdit}
              onChange={(e) => setPayload((p) => ({ ...p, showOnPdp: e.target.checked }))}
            />
            {ar ? "إظهار اللوحة في صفحة المنتج" : "Show panel on product page"}
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={payload.photosEnabled}
              disabled={!canEdit}
              onChange={(e) => setPayload((p) => ({ ...p, photosEnabled: e.target.checked }))}
            />
            {ar ? "السماح برفع الصور" : "Allow photo uploads"}
          </label>
          <TextField
            label={ar ? "الحد الأقصى للصور" : "Max photos"}
            type="number"
            dense
            disabled={!canEdit}
            value={String(payload.maxPhotos)}
            onChange={(e) =>
              setPayload((p) => ({ ...p, maxPhotos: Number(e.target.value) || 0 }))
            }
          />
          <Field label={ar ? "من يتحمل شحن الإرجاع" : "Return shipping payer"}>
            <select
              className="rad-slc w-full"
              disabled={!canEdit}
              value={payload.copy.returnShippingPayer}
              onChange={(e) =>
                patchCopy(
                  "returnShippingPayer",
                  e.target.value as ReturnPolicyCopy["returnShippingPayer"]
                )
              }
            >
              <option value="customer">{ar ? "المشتري" : "Customer"}</option>
              <option value="merchant">{ar ? "المتجر" : "Merchant"}</option>
              <option value="shared">{ar ? "مشترك" : "Shared"}</option>
            </select>
          </Field>
        </section>
      ) : null}

      {tab === "tiers" ? (
        <section className="space-y-3" role="tabpanel">
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar
              ? "windowDays = 0 يعني لا تغيير رأي (غطاء التالف يبقى)."
              : "windowDays = 0 means no change-of-mind (defect cover remains)."}
          </p>
          {payload.tiers.map((tier, idx) => (
            <div
              key={tier.id || idx}
              className="grid gap-2 rounded-lg border border-[color:var(--rad-bd)] p-3 sm:grid-cols-3"
            >
              <TextField
                label="minUsd"
                type="number"
                dense
                disabled={!canEdit}
                value={String(tier.minUsd)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPayload((p) => ({
                    ...p,
                    tiers: p.tiers.map((r, i) => (i === idx ? { ...r, minUsd: v } : r)),
                  }));
                }}
              />
              <TextField
                label="maxUsd"
                type="number"
                dense
                disabled={!canEdit}
                value={tier.maxUsd == null ? "" : String(tier.maxUsd)}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  const v = raw === "" ? null : Number(raw);
                  setPayload((p) => ({
                    ...p,
                    tiers: p.tiers.map((r, i) => (i === idx ? { ...r, maxUsd: v } : r)),
                  }));
                }}
              />
              <TextField
                label="windowDays"
                type="number"
                dense
                disabled={!canEdit}
                value={String(tier.windowDays)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPayload((p) => ({
                    ...p,
                    tiers: p.tiers.map((r, i) => (i === idx ? { ...r, windowDays: v } : r)),
                  }));
                }}
              />
              <TextField
                label={ar ? "تسمية عربية" : "Label AR"}
                dense
                disabled={!canEdit}
                value={tier.labelAr}
                onChange={(e) => {
                  const v = e.target.value;
                  setPayload((p) => ({
                    ...p,
                    tiers: p.tiers.map((r, i) => (i === idx ? { ...r, labelAr: v } : r)),
                  }));
                }}
              />
              <TextField
                label={ar ? "تسمية إنجليزية" : "Label EN"}
                dense
                disabled={!canEdit}
                value={tier.labelEn}
                onChange={(e) => {
                  const v = e.target.value;
                  setPayload((p) => ({
                    ...p,
                    tiers: p.tiers.map((r, i) => (i === idx ? { ...r, labelEn: v } : r)),
                  }));
                }}
              />
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={tier.active}
                  disabled={!canEdit}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setPayload((p) => ({
                      ...p,
                      tiers: p.tiers.map((r, i) => (i === idx ? { ...r, active: v } : r)),
                    }));
                  }}
                />
                {ar ? "نشطة" : "Active"}
              </label>
            </div>
          ))}
          {canEdit ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setPayload((p) => ({
                  ...p,
                  tiers: [
                    ...p.tiers,
                    {
                      minUsd: 0,
                      maxUsd: null,
                      windowDays: 0,
                      sortOrder: (p.tiers.length + 1) * 10,
                      active: true,
                      labelAr: "",
                      labelEn: "",
                    },
                  ],
                }))
              }
            >
              {ar ? "إضافة طبقة" : "Add tier"}
            </Button>
          ) : null}
        </section>
      ) : null}

      {tab === "texts" ? (
        <section className="grid gap-6 lg:grid-cols-2" role="tabpanel">
          <div className="space-y-3">
            {COPY_FIELDS.map(([name, labelAr, labelEn]) => (
              <Field key={name} label={ar ? labelAr : labelEn}>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={payload.copy[name]}
                  onChange={(e) => patchCopy(name, e.target.value)}
                  className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
                />
              </Field>
            ))}
          </div>
          <aside className="space-y-3 rounded-xl border border-[color:var(--returns-purple)]/25 p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={cn(
                  "min-h-11 rounded-full border px-3 text-sm",
                  previewLang === "ar"
                    ? "border-[color:var(--returns-champagne)]"
                    : "border-[color:var(--rad-bd)]"
                )}
                onClick={() => setPreviewLang("ar")}
              >
                العربية
              </button>
              <button
                type="button"
                className={cn(
                  "min-h-11 rounded-full border px-3 text-sm",
                  previewLang === "en"
                    ? "border-[color:var(--returns-champagne)]"
                    : "border-[color:var(--rad-bd)]"
                )}
                onClick={() => setPreviewLang("en")}
              >
                English
              </button>
            </div>
            <p className="text-xs text-[color:var(--rad-tx2)]">
              {ar ? "معاينة حية (مسودة — ليست منشورة بعد)." : "Live preview (draft — not published yet)."}
            </p>
            <div className="space-y-2 text-sm leading-relaxed" dir={previewLang === "ar" ? "rtl" : "ltr"}>
              <p>{previewLang === "ar" ? payload.copy.introAr : payload.copy.introEn}</p>
              <p>{previewLang === "ar" ? payload.copy.defectCoverAr : payload.copy.defectCoverEn}</p>
              <p>{previewLang === "ar" ? payload.copy.changeOfMindAr : payload.copy.changeOfMindEn}</p>
              <p className="text-[color:var(--rad-tx2)]">
                {previewLang === "ar" ? payload.copy.noteAr : payload.copy.noteEn}
              </p>
            </div>
          </aside>
        </section>
      ) : null}

      {tab === "sla" ? (
        <section className="grid gap-3 sm:grid-cols-2" role="tabpanel">
          <TextField
            label={ar ? "مهلة الرد (أيام عمل)" : "Response SLA (business days)"}
            type="number"
            dense
            disabled={!canEdit}
            value={String(payload.copy.responseSlaDays)}
            onChange={(e) => patchCopy("responseSlaDays", Number(e.target.value) || 1)}
          />
          <TextField
            label={ar ? "مهلة الفحص (أيام عمل)" : "Inspect SLA (business days)"}
            type="number"
            dense
            disabled={!canEdit}
            value={String(payload.inspectSlaDays)}
            onChange={(e) =>
              setPayload((p) => ({ ...p, inspectSlaDays: Number(e.target.value) || 1 }))
            }
          />
          <TextField
            label={ar ? "مهلة الاسترداد (أيام)" : "Refund SLA (days)"}
            type="number"
            dense
            disabled={!canEdit}
            value={String(payload.refundSlaDays)}
            onChange={(e) =>
              setPayload((p) => ({ ...p, refundSlaDays: Number(e.target.value) || 1 }))
            }
          />
          <TextField
            label={ar ? "تنبيه عند % من المهلة" : "Warn at % of SLA"}
            type="number"
            dense
            disabled={!canEdit}
            value={String(payload.slaWarnPercent)}
            onChange={(e) =>
              setPayload((p) => ({ ...p, slaWarnPercent: Number(e.target.value) || 80 }))
            }
          />
          <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={payload.alertBadgeEnabled}
              disabled={!canEdit}
              onChange={(e) =>
                setPayload((p) => ({ ...p, alertBadgeEnabled: e.target.checked }))
              }
            />
            {ar ? "شارة عدّاد في الإدارة لطلب جديد" : "Admin badge counter for new requests"}
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={payload.alertEmailEnabled}
              disabled={!canEdit}
              onChange={(e) =>
                setPayload((p) => ({ ...p, alertEmailEnabled: e.target.checked }))
              }
            />
            {ar
              ? "بريد للدعم عند طلب جديد / رد عميل / استرداد كبير (يتطلّب إعداد البيئة)"
              : "Email ops on new request / customer reply / large refund (requires env transport)"}
          </label>
          <p className="text-xs text-[color:var(--rad-tx2)] sm:col-span-2">
            {ar
              ? "معطّل افتراضياً. لا يُرسل شيء دون RETURNS_OPS_EMAIL_TO + RESEND_API_KEY (أو webhook)، وبدون هذا المفتاح أو RETURNS_OPS_EMAIL_FORCE=1. الحمولة بلا بيانات عميل. واتساب الخارجي ما زال معطّلاً."
              : "Off by default. Nothing sends without RETURNS_OPS_EMAIL_TO + RESEND_API_KEY (or webhook), plus this flag or RETURNS_OPS_EMAIL_FORCE=1. Payloads omit customer PII. External WhatsApp stays disabled."}
          </p>
        </section>
      ) : null}

      {tab === "products" ? (
        <ProductsExceptionsPanel
          ar={ar}
          canEdit={canEdit}
          products={products}
          pending={pending}
          onSaved={() => router.refresh()}
          setError={setError}
          setOk={setOk}
          start={start}
        />
      ) : null}

      {tab === "templates" ? (
        <TemplatesPanel
          ar={ar}
          canEdit={canEdit}
          templates={templates}
          pending={pending}
          onSaved={() => router.refresh()}
          setError={setError}
          setOk={setOk}
          start={start}
        />
      ) : null}
    </div>
  );
}

function ProductsExceptionsPanel({
  ar,
  canEdit,
  products,
  pending,
  onSaved,
  setError,
  setOk,
  start,
}: {
  ar: boolean;
  canEdit: boolean;
  products: ProductExceptionRow[];
  pending: boolean;
  onSaved: () => void;
  setError: (v: string | null) => void;
  setOk: (v: string | null) => void;
  start: (cb: () => Promise<void>) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = products.filter((p) => {
    const hay = `${p.nameAr} ${p.nameEn} ${p.slug}`.toLowerCase();
    return hay.includes(q.trim().toLowerCase());
  });

  return (
    <section className="space-y-4" role="tabpanel">
      <TextField
        label={ar ? "بحث عن منتج" : "Search products"}
        dense
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="space-y-3">
        {filtered.slice(0, 40).map((p) => (
          <form
            key={p.id}
            className="grid gap-2 rounded-lg border border-[color:var(--rad-bd)] p-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (!canEdit) return;
              const fd = new FormData(e.currentTarget);
              setError(null);
              setOk(null);
              start(async () => {
                const res = await saveProductReturnExceptionAction(fd);
                if (!res.ok) setError(res.error);
                else {
                  setOk(ar ? "حُفظ استثناء المنتج." : "Product exception saved.");
                  onSaved();
                }
              });
            }}
          >
            <input type="hidden" name="productId" value={p.id} />
            <div>
              <p className="font-medium text-[color:var(--rad-tx)]">
                {ar ? p.nameAr || p.nameEn : p.nameEn || p.nameAr}
              </p>
              <p className="text-xs text-[color:var(--rad-tx2)]">
                <bdi dir="ltr">{p.slug}</bdi>
                {p.retailPrice != null ? ` · $${Number(p.retailPrice)}` : ""}
                {` · ${p.status}`}
              </p>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="returnsExcluded"
                value="1"
                defaultChecked={p.returnsExcluded}
                disabled={!canEdit}
              />
              {ar ? "مستثنى" : "Excluded"}
            </label>
            <TextField
              name="returnCustomWindowDays"
              label={ar ? "مدة مخصصة (أيام)" : "Custom days"}
              type="number"
              dense
              disabled={!canEdit}
              defaultValue={
                p.returnCustomWindowDays == null ? "" : String(p.returnCustomWindowDays)
              }
              helper={ar ? "فارغ = الطبقات" : "Empty = tiers"}
            />
            <Button type="submit" disabled={pending || !canEdit}>
              {ar ? "حفظ" : "Save"}
            </Button>
          </form>
        ))}
      </div>
    </section>
  );
}

function TemplatesPanel({
  ar,
  canEdit,
  templates,
  pending,
  onSaved,
  setError,
  setOk,
  start,
}: {
  ar: boolean;
  canEdit: boolean;
  templates: TemplateRow[];
  pending: boolean;
  onSaved: () => void;
  setError: (v: string | null) => void;
  setOk: (v: string | null) => void;
  start: (cb: () => Promise<void>) => void;
}) {
  return (
    <section className="space-y-6" role="tabpanel">
      {templates.map((t) => (
        <form
          key={t.id}
          className="space-y-3 rounded-lg border border-[color:var(--rad-bd)] p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canEdit) return;
            const fd = new FormData(e.currentTarget);
            setError(null);
            setOk(null);
            start(async () => {
              const res = await saveReturnReplyTemplateAction(fd);
              if (!res.ok) setError(res.error);
              else {
                setOk(ar ? "حُفظ القالب." : "Template saved.");
                onSaved();
              }
            });
          }}
        >
          <input type="hidden" name="id" value={t.id} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              {ar ? t.labelAr : t.labelEn || t.labelAr}
              {t.system ? (
                <span className="ms-2 text-xs text-[color:var(--rad-tx2)]">
                  {ar ? "(نظامي)" : "(system)"}
                </span>
              ) : null}
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="active"
                value="1"
                defaultChecked={t.active}
                disabled={!canEdit}
              />
              {ar ? "نشط" : "Active"}
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              name="labelAr"
              label={ar ? "عنوان عربي" : "Label AR"}
              dense
              disabled={!canEdit}
              defaultValue={t.labelAr}
            />
            <TextField
              name="labelEn"
              label={ar ? "عنوان إنجليزي" : "Label EN"}
              dense
              disabled={!canEdit}
              defaultValue={t.labelEn}
            />
          </div>
          <Field label={ar ? "النص عربي" : "Body AR"}>
            <textarea
              name="bodyAr"
              rows={3}
              disabled={!canEdit}
              defaultValue={t.bodyAr}
              className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            />
          </Field>
          <Field label={ar ? "النص إنجليزي" : "Body EN"}>
            <textarea
              name="bodyEn"
              rows={3}
              disabled={!canEdit}
              defaultValue={t.bodyEn}
              className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            />
          </Field>
          <Button type="submit" disabled={pending || !canEdit}>
            {ar ? "حفظ القالب" : "Save template"}
          </Button>
        </form>
      ))}

      {canEdit ? (
        <form
          className="space-y-3 rounded-lg border border-dashed border-[color:var(--returns-champagne)]/40 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            setOk(null);
            start(async () => {
              const res = await saveReturnReplyTemplateAction(fd);
              if (!res.ok) setError(res.error);
              else {
                setOk(ar ? "أُضيف قالب جديد." : "New template added.");
                e.currentTarget.reset();
                onSaved();
              }
            });
          }}
        >
          <p className="font-medium">{ar ? "إضافة قالب" : "Add template"}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField name="labelAr" label={ar ? "عنوان عربي" : "Label AR"} dense required />
            <TextField name="labelEn" label={ar ? "عنوان إنجليزي" : "Label EN"} dense />
          </div>
          <Field label={ar ? "النص عربي" : "Body AR"}>
            <textarea
              name="bodyAr"
              rows={3}
              required
              className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            />
          </Field>
          <Field label={ar ? "النص إنجليزي" : "Body EN"}>
            <textarea
              name="bodyEn"
              rows={3}
              className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            />
          </Field>
          <input type="hidden" name="active" value="1" />
          <Button type="submit" disabled={pending}>
            {ar ? "إضافة" : "Add"}
          </Button>
        </form>
      ) : null}
    </section>
  );
}

/** Keep type import used for tiers shape compatibility. */
export type { ReturnTierView };
