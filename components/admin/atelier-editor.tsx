"use client";

import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { OudSpecsFields } from "@/components/admin/oud-specs-fields";
import { saveAtelierPresentationAction } from "@/app/atelier-actions";
import type { SuggestEnLabels } from "@/components/admin/suggest-en";
import type { OudSpecsFormValues } from "@/lib/catalog/oud-specs";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export type AtelierEditorModel = {
  id: string;
  publicToken: string;
  pageUrl: string;
  status: string;
  clientName: string;
  modelNameAr: string;
  modelNameEn: string;
  modelNumber: string;
  headlineAr: string;
  headlineEn: string;
  leadAr: string;
  leadEn: string;
  workshopNoteAr: string;
  workshopNoteEn: string;
  priceUsd: number;
  whatsappE164: string;
  heroImagePath: string;
  sideImagePath: string;
  oudForm: OudSpecsFormValues;
};

function Field({
  label,
  name,
  defaultValue,
  multiline,
  dir,
}: {
  label: string;
  name: string;
  defaultValue: string;
  multiline?: boolean;
  dir?: string;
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
    </label>
  );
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
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pageUrl, setPageUrl] = useState(row.pageUrl);
  const [copied, setCopied] = useState(false);

  const onSubmit = (formData: FormData) => {
    setMsg(null);
    setErr(null);
    start(async () => {
      const res = await saveAtelierPresentationAction(formData);
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      if (res.pageUrl) setPageUrl(res.pageUrl);
      setMsg(locale === "ar" ? "حُفظ العرض." : "Presentation saved.");
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setErr(locale === "ar" ? "تعذّر النسخ" : "Copy failed");
    }
  };

  return (
    <form action={onSubmit} className="space-y-6" encType="multipart/form-data">
      <input type="hidden" name="id" value={row.id} />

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
          {locale === "ar" ? "نسخ الرابط" : "Copy link"}
        </button>
        <a
          href={pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5"
        >
          <ExternalLink className="size-4" strokeWidth={1.5} />
          {locale === "ar" ? "فتح" : "Open"}
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs text-[color:var(--rad-muted)]">
            {locale === "ar" ? "الحالة" : "Status"}
          </span>
          <select
            name="status"
            defaultValue={row.status}
            className="w-full rounded-[10px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] px-3 py-2.5 text-sm"
          >
            <option value="draft">{locale === "ar" ? "مسودة" : "Draft"}</option>
            <option value="live">{locale === "ar" ? "منشور (رابط سري)" : "Live (secret link)"}</option>
            <option value="archived">{locale === "ar" ? "مؤرشف" : "Archived"}</option>
          </select>
        </label>
        <Field
          label={locale === "ar" ? "اسم العميل (اختياري)" : "Client name (optional)"}
          name="clientName"
          defaultValue={row.clientName}
        />
        <Field
          label={locale === "ar" ? "اسم الموديل · عربي" : "Model name · AR"}
          name="modelNameAr"
          defaultValue={row.modelNameAr}
        />
        <Field
          label={locale === "ar" ? "اسم الموديل · إنجليزي" : "Model name · EN"}
          name="modelNameEn"
          defaultValue={row.modelNameEn}
          dir="ltr"
        />
        <Field
          label={locale === "ar" ? "رقم الموديل" : "Model number"}
          name="modelNumber"
          defaultValue={row.modelNumber}
          dir="ltr"
        />
        <Field
          label={locale === "ar" ? "السعر (USD)" : "Price (USD)"}
          name="priceUsd"
          defaultValue={String(row.priceUsd)}
          dir="ltr"
        />
        <Field
          label={
            locale === "ar"
              ? "واتساب CTA (أرقام فقط، فارغ = رقم المنصة)"
              : "WhatsApp CTA (digits; empty = platform)"
          }
          name="whatsappE164"
          defaultValue={row.whatsappE164}
          dir="ltr"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={locale === "ar" ? "عنوان البطولة · عربي" : "Headline · AR"}
          name="headlineAr"
          defaultValue={row.headlineAr}
        />
        <Field
          label={locale === "ar" ? "عنوان البطولة · إنجليزي" : "Headline · EN"}
          name="headlineEn"
          defaultValue={row.headlineEn}
          dir="ltr"
        />
        <Field
          label={locale === "ar" ? "المقدمة · عربي" : "Lead · AR"}
          name="leadAr"
          defaultValue={row.leadAr}
          multiline
        />
        <Field
          label={locale === "ar" ? "المقدمة · إنجليزي" : "Lead · EN"}
          name="leadEn"
          defaultValue={row.leadEn}
          multiline
          dir="ltr"
        />
        <Field
          label={locale === "ar" ? "ملاحظة الورشة · عربي" : "Workshop note · AR"}
          name="workshopNoteAr"
          defaultValue={row.workshopNoteAr}
          multiline
        />
        <Field
          label={locale === "ar" ? "ملاحظة الورشة · إنجليزي" : "Workshop note · EN"}
          name="workshopNoteEn"
          defaultValue={row.workshopNoteEn}
          multiline
          dir="ltr"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs text-[color:var(--rad-muted)]">
            {locale === "ar" ? "صورة الوجه" : "Face photo"}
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
            {locale === "ar" ? "صورة الجانب" : "Side photo"}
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
        {locale === "ar"
          ? "توليد رابط سري جديد (يُبطل الرابط القديم)"
          : "Rotate secret link (invalidates the old URL)"}
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="rad-btn rad-pri" disabled={pending}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
          ) : null}
          {locale === "ar" ? "حفظ العرض" : "Save presentation"}
        </button>
        {msg ? <p className="text-sm text-[color:var(--ok)]">{msg}</p> : null}
        {err ? <p className="text-sm text-[color:var(--danger)]">{err}</p> : null}
      </div>
    </form>
  );
}
