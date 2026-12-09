"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { upsertProductAction, type ActionResult } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { CurrencySelect } from "@/components/ui/currency-select";
import { TextField } from "@/components/ui/text-field";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { OudLiveModel } from "@/components/admin/oud-live-model";
import { OudSpecsFields } from "@/components/admin/oud-specs-fields";
import { ProductLivePreview } from "@/components/admin/product-live-preview";
import {
  SuggestEnButton,
  SuggestEnTextAreaPair,
  SuggestEnTextPair,
  useSuggestEnglish,
} from "@/components/admin/suggest-en";
import { normalizeShippingClass } from "@/lib/catalog/constants";
import { omitOudAnatomy } from "@/lib/catalog/oud-anatomy";
import {
  EMPTY_OUD_SPECS_FORM,
  type OudSpecsFormValues,
} from "@/lib/catalog/oud-specs";
import { productSlugCandidate } from "@/lib/catalog/slug";
import {
  controlClass,
  controlLabelClass,
  controlLabelTextClass,
  formErrorClass,
} from "@/lib/ui/form-classes";
import { formatAdminMoney } from "@/lib/i18n/admin-format";
import { Field, Input, Select } from "@/components/ui-kit/field";

function fieldScore(value: string, weight = 1) {
  return value.trim().length > 0 ? weight : 0;
}

const initial: ActionResult | null = null;

type CategoryOption = { id: string; nameEn: string; nameAr: string; slug: string };

type ProductValues = {
  id?: string;
  slug?: string;
  nameAr?: string;
  nameEn?: string;
  modelNameAr?: string;
  modelNameEn?: string;
  modelNumber?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  specsTextAr?: string;
  specsTextEn?: string;
  categoryId?: string;
  retailPrice?: string;
  compareAtPrice?: string;
  currency?: string;
  status?: string;
  availability?: string;
  stockQuantity?: string;
  lowStockThreshold?: string;
  wholesaleEligible?: boolean;
  returnsExcluded?: boolean;
  returnCustomWindowDays?: number | null;
  badgeNew?: boolean;
  badgeFeatured?: boolean;
  badgeSale?: boolean;
  weightKg?: string;
  shippingClass?: string;
  mediaPresentation?: string;
  showOudAnatomy?: boolean | null;
  oudSpecs?: OudSpecsFormValues;
};

export function ProductForm({
  categories,
  product,
  labels,
  locale,
  showCompareAtPrice = true,
  imageCount = 0,
  previewImagePath = null,
  media = { images: 0, video: false, audio: false },
}: {
  categories: CategoryOption[];
  product?: ProductValues;
  labels: Dictionary["adminUi"];
  locale: Locale;
  /** Compare-at / discount field — on by default for real sales. */
  showCompareAtPrice?: boolean;
  /** Images already attached to the product (0 on create). */
  imageCount?: number;
  /** Primary image path for the live card preview. */
  previewImagePath?: string | null;
  media?: { images: number; video: boolean; audio: boolean };
}) {
  const ar = locale === "ar";
  const f = labels.form;
  const isEdit = Boolean(product?.id);
  const [state, action, pending] = useActionState(upsertProductAction, initial);
  const [nameAr, setNameAr] = useState(product?.nameAr ?? "");
  const [nameEn, setNameEn] = useState(product?.nameEn ?? "");
  const [descAr, setDescAr] = useState(product?.descriptionAr ?? "");
  const [descEn, setDescEn] = useState(product?.descriptionEn ?? "");
  const [price, setPrice] = useState(product?.retailPrice ?? "");
  const [currency, setCurrency] = useState(product?.currency ?? "USD");
  const [status, setStatus] = useState(product?.status ?? "draft");
  const [dirty, setDirty] = useState(false);
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ""
  );
  const [shippingClass, setShippingClass] = useState(
    normalizeShippingClass(product?.shippingClass)
  );
  const explicitAnatomy =
    product?.showOudAnatomy === true || product?.showOudAnatomy === false;
  const [anatomyTouched, setAnatomyTouched] = useState(explicitAnatomy);
  const initialCategory = categories.find(
    (c) => c.id === (product?.categoryId ?? categories[0]?.id)
  );
  const [showAnatomy, setShowAnatomy] = useState(() => {
    if (product?.showOudAnatomy === true) return true;
    if (product?.showOudAnatomy === false) return false;
    return !omitOudAnatomy({
      showOudAnatomy: null,
      shippingClass: product?.shippingClass,
      category: initialCategory ?? null,
    });
  });
  const [enNameTouched, setEnNameTouched] = useState(
    Boolean(product?.nameEn?.trim())
  );
  const [enDescTouched, setEnDescTouched] = useState(
    Boolean(product?.descriptionEn?.trim())
  );
  const translateLabels = {
    translateSuggest: f.translateSuggest,
    translatePending: f.translatePending,
    translateFailed: f.translateFailed,
  };
  const {
    suggesting,
    error: translateError,
    runSuggest,
    scheduleSuggest,
  } = useSuggestEnglish(translateLabels);

  const previewSlug = isEdit
    ? product?.slug ?? ""
    : productSlugCandidate(nameEn, nameAr) || "product";

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  useEffect(() => {
    if (anatomyTouched) return;
    setShowAnatomy(
      !omitOudAnatomy({
        showOudAnatomy: null,
        shippingClass,
        category: selectedCategory,
      })
    );
  }, [anatomyTouched, selectedCategory, shippingClass]);

  useEffect(() => {
    if (!dirty) return;
    function onLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const hasNameAr = nameAr.trim().length > 0;
  const hasImage = imageCount > 0;
  const canPublish = hasNameAr && hasImage;
  const publishBlocked = status === "published" && !canPublish;
  const publishBlockedText = !hasNameAr
    ? f.publishNeedsNameAr
    : !hasImage
      ? f.publishNeedsImage
      : null;

  const arScore =
    fieldScore(nameAr, 2) + fieldScore(descAr, 1) + (hasImage ? 1 : 0);
  const enScore = fieldScore(nameEn, 2) + fieldScore(descEn, 1);
  const arPct = Math.round((arScore / 4) * 100);
  const enPct = Math.round((enScore / 3) * 100);

  const categoryName = (c: CategoryOption) =>
    (locale === "ar" ? c.nameAr || c.nameEn : c.nameEn || c.nameAr) || c.slug;

  const errorText =
    state && !state.ok
      ? state.error === "PUBLISH_NEEDS_NAME_AR"
        ? f.publishNeedsNameAr
        : state.error === "PUBLISH_NEEDS_IMAGE"
          ? f.publishNeedsImage
          : state.error === "MODEL_MARK_REQUIRED"
            ? f.modelMarkRequired
            : state.error
      : null;

  const previewPrice =
    price.trim() && currency.trim()
      ? formatAdminMoney(Number(price) || 0, currency, locale)
      : price.trim() || "—";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
    <form
      action={action}
      className="relative space-y-5 pb-20"
      onChange={() => setDirty(true)}
    >
      <section id="sec-details" className="rad-pform-sec scroll-mt-28 space-y-4">
      <h3
        className="text-base font-semibold"
        style={{ color: "var(--rad-tx)" }}
      >
        {ar ? "البيانات الأساسية" : "Basic details"}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium" style={{ color: "var(--rad-tx3)" }}>
            {labels.completenessAr}
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--ro-bg-sunken)]">
            <div
              className="h-full bg-[var(--ro-accent-fg)] transition-[width]"
              style={{ width: `${arPct}%` }}
            />
          </div>
        </div>
        <div>
          <p className="text-xs font-medium" style={{ color: "var(--rad-tx3)" }}>
            {labels.completenessEn}
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--ro-bg-sunken)]">
            <div
              className="h-full bg-[var(--ro-progress-700,var(--ro-accent-fg))] transition-[width]"
              style={{ width: `${enPct}%` }}
            />
          </div>
        </div>
      </div>
      {product?.id ? <input type="hidden" name="id" value={product.id} /> : null}
      <input type="hidden" name="slug" value={isEdit ? product?.slug ?? "" : ""} />
      <div className="space-y-1.5">
        <p className={controlLabelTextClass}>{f.slug}</p>
        <p
          className="rounded-[12px] border border-[color:var(--ro-border-subtle)] bg-[color:var(--ro-bg-sunken)] px-3 py-2.5 font-mono text-sm text-[color:var(--ro-text-2)]"
          dir="ltr"
        >
          {previewSlug || "—"}
        </p>
        <p className="text-xs text-[color:var(--ro-text-muted)]">
          {isEdit ? f.slugLockedHint : f.slugAutoHint}
        </p>
      </div>
      <p className="text-xs text-[color:var(--ro-text-muted)]">
        {f.translateDraftHint}
      </p>
      {translateError ? (
        <p role="alert" className="text-xs text-[color:var(--ro-danger,#e07070)]">
          {translateError}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          name="nameAr"
          label={f.productNameAr}
          value={nameAr}
          onChange={(e) => {
            const v = e.target.value;
            setNameAr(v);
            scheduleSuggest("name", v, setNameEn, enNameTouched, 900);
          }}
          dir="rtl"
          dense
        />
        <div className="space-y-1.5">
          <TextField
            name="nameEn"
            label={f.productNameEn}
            value={nameEn}
            onChange={(e) => {
              setEnNameTouched(true);
              setNameEn(e.target.value);
            }}
            dir="ltr"
            dense
          />
          <SuggestEnButton
            labels={translateLabels}
            suggesting={suggesting}
            disabled={!nameAr.trim()}
            onClick={() => {
              setEnNameTouched(false);
              runSuggest(
                nameAr,
                (t) => {
                  setNameEn(t);
                  setEnNameTouched(false);
                },
                false
              );
            }}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <SuggestEnTextPair
            arName="modelNameAr"
            enName="modelNameEn"
            arLabel={f.modelNameAr}
            enLabel={f.modelNameEn}
            arDefault={product?.modelNameAr ?? ""}
            enDefault={product?.modelNameEn ?? ""}
            labels={translateLabels}
            dense
          />
        </div>
        <TextField
          name="modelNumber"
          label={f.modelNumber}
          helper={f.modelNumberHelp}
          defaultValue={product?.modelNumber ?? ""}
          dir="ltr"
          dense
        />
      </div>
      <TextArea
        name="descriptionAr"
        label={f.descriptionAr}
        dir="rtl"
        value={descAr}
        onChange={(v) => {
          setDescAr(v);
          scheduleSuggest("desc", v, setDescEn, enDescTouched, 1100);
        }}
      />
      <div className="space-y-1.5">
        <TextArea
          name="descriptionEn"
          label={f.descriptionEn}
          dir="ltr"
          value={descEn}
          onChange={(v) => {
            setEnDescTouched(true);
            setDescEn(v);
          }}
        />
        <SuggestEnButton
          labels={translateLabels}
          suggesting={suggesting}
          disabled={!descAr.trim()}
          onClick={() => {
            setEnDescTouched(false);
            runSuggest(
              descAr,
              (t) => {
                setDescEn(t);
                setEnDescTouched(false);
              },
              false
            );
          }}
        />
      </div>
      <Field label={f.category}>
        {categories.length === 0 ? (
          <div className="space-y-2">
            <p className="text-sm text-[color:var(--rad-muted)]">
              {ar
                ? "لا توجد فئات بعد. أضف فئة أولاً ثم عد لإضافة المنتج."
                : "No categories yet. Add a category first, then create the product."}
            </p>
            <Link href="/admin/categories" className="rad-btn rad-gh rad-sm inline-flex">
              {ar ? "إدارة الفئات" : "Manage categories"}
            </Link>
          </div>
        ) : (
          <Select
            name="categoryId"
            required
            value={categoryId}
            onChange={(e) => {
              setDirty(true);
              setCategoryId(e.target.value);
            }}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      </section>

      <section id="sec-specs" className="rad-pform-sec scroll-mt-28 space-y-4">
      <h3 className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
        {ar ? "التشريح والمواصفات" : "Anatomy and specifications"}
      </h3>
      <fieldset className="space-y-3 rounded-[var(--ro-r-sm)] border border-ro-line p-4">
        <legend className={controlLabelTextClass}>
          {ar ? "عرض التشريح في المتجر" : "Anatomy on the storefront"}
        </legend>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name="showOudAnatomy"
            value="yes"
            className="mt-1"
            checked={showAnatomy}
            onChange={() => {
              setDirty(true);
              setAnatomyTouched(true);
              setShowAnatomy(true);
            }}
          />
          <span>
            {ar
              ? "عود — مواصفات وأبعاد ونموذج التشريح"
              : "Oud — specifications, measures, and the anatomy model"}
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name="showOudAnatomy"
            value="no"
            className="mt-1"
            checked={!showAnatomy}
            onChange={() => {
              setDirty(true);
              setAnatomyTouched(true);
              setShowAnatomy(false);
            }}
          />
          <span>
            {ar
              ? "بدون تشريح — إكسسوار أو ريشة أو أي قطعة ليست عوداً"
              : "No anatomy — accessory, risha, or any piece that is not an oud"}
          </span>
        </label>
        <p className="text-xs text-ro-muted">
          {ar
            ? "الإكسسوار والريشة يبدآن بلا تشريح. إخفاء التشريح لا يمسح مواصفات عود محفوظة سابقاً، ولا يغيّر السعر أو الصور."
            : "Accessories and rishas start without anatomy. Hiding it keeps any oud details already stored, and does not change price or photographs."}
        </p>
      </fieldset>
      {showAnatomy ? (
      <>
      {/* the model stays beside the measures while they are typed */}
      <div className="rad-oudwork">
        <div className="rad-oudwork__in">
        <div className="rad-oudwork__model">
          <OudLiveModel ar={ar} />
        </div>
        <div className="rad-oudwork__fields">
          <OudSpecsFields
            labels={f}
            values={product?.oudSpecs ?? EMPTY_OUD_SPECS_FORM}
            translate={translateLabels}
            locale={locale}
          />
        </div>
        </div>
      </div>
      <SuggestEnTextAreaPair
        arName="specsTextAr"
        enName="specsTextEn"
        arLabel={f.specsAr}
        enLabel={f.specsEn}
        arDefault={product?.specsTextAr ?? ""}
        enDefault={product?.specsTextEn ?? ""}
        arHelper={f.specsHelp}
        labels={translateLabels}
      />
      </>
      ) : (
        <p className="text-sm text-[color:var(--rad-muted)]">
          {ar
            ? "الصفحة تعرض الصور والوصف والسعر فقط، بلا مواصفات ولا أبعاد ولا نموذج."
            : "The page shows photographs, description, and price only — no specifications, measures, or model."}
        </p>
      )}
      </section>

      <section id="sec-pricing" className="rad-pform-sec scroll-mt-28 space-y-4">
      <h3
        className="text-base font-semibold"
        style={{ color: "var(--rad-tx)" }}
      >
        {ar ? "التسعير والحالة" : "Pricing & status"}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          name="retailPrice"
          label={f.retailPrice}
          type="number"
          step="0.01"
          dir="ltr"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
          dense
        />
        {showCompareAtPrice ? (
          <TextField
            name="compareAtPrice"
            label={f.compareAtPrice}
            helper={f.compareAtHelp}
            type="number"
            step="0.01"
            dir="ltr"
            defaultValue={product?.compareAtPrice ?? ""}
            dense
          />
        ) : product?.compareAtPrice ? (
          <input type="hidden" name="compareAtPrice" value={product.compareAtPrice} />
        ) : null}
      </div>
      <CurrencySelect
        name="currency"
        required
        value={currency}
        onChange={(code) => {
          setDirty(true);
          setCurrency(code);
        }}
        labels={{
          currency: f.currency,
          currencyUsd: f.currencyUsd,
          currencySyp: f.currencySyp,
          currencyHelp: f.currencyHelp,
        }}
        className="max-w-xs"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={f.statusLabel}
          hint={publishBlockedText ?? f.publishRulesHint}
        >
          <Select
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-describedby="publish-rules-help"
          >
            {(["draft", "published", "archived"] as const).map((s) => (
              <option
                key={s}
                value={s}
                disabled={s === "published" && !canPublish && status !== "published"}
              >
                {labels.productStatus[s] ?? s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={f.availabilityLabel} hint={f.availabilityHelp}>
          <Select
            name="availability"
            defaultValue={product?.availability ?? "available"}
            aria-describedby="availability-help"
          >
            {(["available", "unavailable"] as const).map((s) => (
              <option key={s} value={s}>
                {labels.availability[s] ?? s}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <fieldset className="space-y-3 rounded-[var(--ro-r-sm)] border border-ro-line p-4">
        <legend className={controlLabelTextClass}>المخزون</legend>
        <p className="text-xs text-ro-muted">
          حدّد عدد القطع المتاحة. عند كل طلب تُحجز القطع تلقائياً، ولا يستطيع أحد طلب أكثر من المتوفر، وتتحوّل الحالة إلى «غير متاح» عند النفاد وتصلك تنبيهات قبلها. اترك الحقل فارغاً لعدم تتبّع المخزون.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الكمية المتاحة" hint="فارغ = غير محدد (بلا حدّ)">
            <Input
              name="stockQuantity"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              dir="ltr"
              defaultValue={product?.stockQuantity ?? ""}
            />
          </Field>
          <Field label="تنبيه عند بقاء" hint="تصلك رسالة تحذير عندما تصل الكمية إلى هذا العدد أو أقل">
            <Input
              name="lowStockThreshold"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              dir="ltr"
              defaultValue={product?.lowStockThreshold ?? "3"}
            />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-3 rounded-[var(--ro-r-sm)] border border-ro-line p-4">
        <legend className={controlLabelTextClass}>{f.storeBadges}</legend>
        <p className="text-xs text-ro-muted">{f.storeBadgesHelp}</p>
        {(
          [
            ["badgeNew", f.badgeNew, product?.badgeNew],
            ["badgeFeatured", f.badgeFeatured, product?.badgeFeatured],
            ["badgeSale", f.badgeSale, product?.badgeSale],
          ] as const
        ).map(([name, label, checked]) => (
          <label key={name} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={name}
              defaultChecked={checked}
              className="size-4"
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-3 rounded-[var(--ro-r-sm)] border border-ro-line p-4">
        <legend className={controlLabelTextClass}>{f.mediaPresentation}</legend>
        <p className="text-xs text-ro-muted">{f.mediaPresentationHelp}</p>
        <select
          name="mediaPresentation"
          className="h-11 w-full rounded-[var(--ro-r-sm)] border border-ro-line bg-ro-canvas px-3 text-sm"
          defaultValue={
            product
              ? product.mediaPresentation === "depth_field" ||
                product.mediaPresentation === "brand_stage"
                ? product.mediaPresentation
                : ""
              : "brand_stage"
          }
        >
          <option value="brand_stage">{f.mediaPresentationBrand}</option>
          <option value="">{f.mediaPresentationDefault}</option>
          <option value="depth_field">{f.mediaPresentationDepth}</option>
        </select>
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="wholesaleEligible"
          defaultChecked={product?.wholesaleEligible}
          className="mt-1"
        />
        <span>
          <span className={controlLabelTextClass}>{f.wholesaleEligible}</span>
          <span className="block text-xs text-ro-muted">
            {f.wholesaleEligibleHelp}
          </span>
        </span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="returnsExcluded"
          defaultChecked={product?.returnsExcluded}
          className="mt-1"
        />
        <span>
          <span className={controlLabelTextClass}>{f.returnsExcluded}</span>
          <span className="block text-xs text-ro-muted">
            {f.returnsExcludedHelp}
          </span>
        </span>
      </label>
      <TextField
        name="returnCustomWindowDays"
        label={ar ? "مدة إرجاع مخصصة (أيام)" : "Custom return window (days)"}
        type="number"
        dense
        defaultValue={
          product?.returnCustomWindowDays == null
            ? ""
            : String(product.returnCustomWindowDays)
        }
        helper={
          ar
            ? "فارغ = طبقات السعر. يُتجاهل عند الاستثناء من تغيير الرأي."
            : "Empty = price tiers. Ignored when change-of-mind is excluded."
        }
      />
      </section>

      <section id="sec-shipping" className="rad-pform-sec scroll-mt-28 space-y-4">
      <h3 className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
        {ar ? "الشحن" : "Shipping"}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          name="weightKg"
          label={ar ? "وزن الوحدة (كغ)" : "Unit weight (kg)"}
          helper={
            ar
              ? "اختياري — إن تُرك فارغاً يُستخدم الوزن المحتسب للصندوق (قاعدة العود)."
              : "Optional — if empty, billable box weight uses the oud-unit heuristic."
          }
          type="number"
          step="0.01"
          min="0.01"
          max="500"
          dir="ltr"
          defaultValue={product?.weightKg ?? ""}
          dense
        />
        <Field
          label={ar ? "فئة الشحن" : "Shipping class"}
          hint={
            ar
              ? "عود · إكسسوار · أخرى — تُستخدم لتقييد طرق الشحن."
              : "Oud · Accessory · Other — used to restrict shipping methods."
          }
        >
          <Select
            name="shippingClass"
            value={shippingClass}
            onChange={(e) => {
              setDirty(true);
              setShippingClass(normalizeShippingClass(e.target.value));
            }}
          >
            {(
              [
                ["oud", ar ? "عود" : "Oud"],
                ["accessory", ar ? "إكسسوار" : "Accessory"],
                ["other", ar ? "أخرى" : "Other"],
              ] as const
            ).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {errorText ? (
        <p role="alert" className={formErrorClass}>
          {errorText}
        </p>
      ) : null}
      {publishBlocked && publishBlockedText ? (
        <p role="alert" className={formErrorClass}>
          {publishBlockedText}
        </p>
      ) : null}
      </section>
      <div className="rad-psave rad-above-tab sticky z-[15] -mx-1 mt-6 flex flex-wrap items-center gap-3 border-t border-[color:var(--rad-bd)] bg-[color:var(--rad-c0)] px-1 py-3">
        <Button
          type="submit"
          loading={pending}
          disabled={publishBlocked || (!isEdit && categories.length === 0)}
        >
          {pending ? f.saving : f.saveProduct}
        </Button>
        {product?.slug && product.status === "published" ? (
          <Link
            href={`/product/${product.slug}`}
            className="text-sm font-medium text-[color:var(--rad-ac)] hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            {f.previewStorefront}
          </Link>
        ) : null}
      </div>
    </form>
    <aside className="space-y-4 xl:sticky xl:top-[84px]">
    <div className="rad-pform-sec">
      <h3 className="mb-3 text-sm font-semibold">{ar ? "جاهزية الصفحة" : "Page readiness"}</h3>
      <ul className="rad-pform-ready">
        {[
          { ok: hasNameAr, t: ar ? "الاسم بالعربية" : "Arabic name" },
          { ok: nameEn.trim().length > 0, t: ar ? "الاسم بالإنجليزية" : "English name" },
          { ok: descAr.trim().length >= 60, t: ar ? "وصف عربي من جملتين على الأقل" : "Arabic description (2+ sentences)" },
          { ok: price.trim().length > 0, t: ar ? "السعر" : "Price" },
          { ok: media.images >= 3, t: ar ? `ثلاث صور على الأقل (${media.images})` : `Three pictures or more (${media.images})` },
          { ok: media.video, t: ar ? "فيديو" : "Video" },
          { ok: media.audio, t: ar ? "تسجيل صوت القطعة" : "Sound recording" },
        ].map((r) => (
          <li key={r.t} data-ok={r.ok || undefined}>
            <span aria-hidden>{r.ok ? <Check className="size-3.5" strokeWidth={2.5} /> : null}</span>
            {r.t}
            <span className="sr-only">{r.ok ? (ar ? "مكتمل" : "done") : ar ? "ناقص" : "missing"}</span>
          </li>
        ))}
      </ul>
    </div>
    <ProductLivePreview
      className="hidden xl:block"
      title={labels.livePreview}
      nameAr={nameAr}
      nameEn={nameEn}
      priceLabel={previewPrice}
      statusLabel={labels.productStatus[status] ?? status}
      imageSrc={previewImagePath}
      imageHint={f.publishNeedsImage}
    />
    </aside>
    </div>
  );
}

function TextArea(props: {
  name: string;
  label: string;
  dir: "ltr" | "rtl";
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className={controlLabelClass}>
      <span className={controlLabelTextClass}>{props.label}</span>
      <textarea
        name={props.name}
        rows={3}
        dir={props.dir}
        value={props.value}
        defaultValue={props.value == null ? props.defaultValue : undefined}
        onChange={
          props.onChange
            ? (e) => props.onChange?.(e.target.value)
            : undefined
        }
        className={controlClass}
      />
    </label>
  );
}
