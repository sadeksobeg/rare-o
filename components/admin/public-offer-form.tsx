"use client";

import {
  adminSetPublicOfferStatusAction,
  adminUpsertPublicOfferAction,
} from "@/app/deal-actions";
import type { ActionResult } from "@/app/actions";
import { SuggestEnButton, useSuggestEnglish } from "@/components/admin/suggest-en";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui-kit/field";
import { Pill, type PillTone } from "@/components/ui-kit/pill";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { offerSlugCandidate } from "@/lib/offers/slug";
import type { OfferAudience, OfferFrame } from "@/lib/offers/gallery";
import { formErrorClass } from "@/lib/ui/form-classes";
import { statusToneToPill } from "@/lib/ui/pill-tone";
import type { StatusTone } from "@/lib/ui/status";
import { fmt } from "@/lib/ui/trader-labels";
import { useUnsavedGuard } from "@/lib/ui/use-unsaved-guard";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

const initial: ActionResult | null = null;

const AUDIENCES: OfferAudience[] = ["trader", "public", "both"];

function offerPillTone(status: string): PillTone {
  const tone: StatusTone =
    status === "published"
      ? "success"
      : status === "unpublished"
        ? "closed"
        : "neutral";
  return statusToneToPill(tone);
}

function publishErrorLabel(
  f: Dictionary["adminUi"]["form"],
  code: string
): string {
  switch (code) {
    case "PUBLISH_NEEDS_TITLE_AR":
      return f.publishNeedsTitleAr;
    case "PUBLISH_NEEDS_SUMMARY_AR":
      return f.publishNeedsSummaryAr;
    case "PUBLISH_NEEDS_PRODUCT_OR_PLATE":
      return f.publishNeedsProductOrPlate;
    default:
      return code;
  }
}

export function PublicOfferForm({
  offer,
  deals,
  products,
  labels,
  locale,
}: {
  offer?: {
    id: string;
    slug: string;
    titleAr: string;
    titleEn: string;
    summaryAr: string;
    summaryEn: string;
    imagePath?: string | null;
    imagePlate?: boolean;
    gallery?: OfferFrame[];
    audience?: string;
    dealProposalId: string | null;
    productId: string | null;
    sortOrder: number;
    status: string;
  };
  deals: Array<{ id: string; reference: string; title: string }>;
  products: Array<{ id: string; slug: string; nameEn: string; nameAr: string }>;
  labels: Dictionary["adminUi"];
  locale: Locale;
}) {
  const f = labels.form;
  const [state, action, pending] = useActionState(
    adminUpsertPublicOfferAction,
    initial
  );
  const router = useRouter();
  const [statusPending, startStatus] = useTransition();
  const [statusError, setStatusError] = useState<string | null>(null);
  const [titleAr, setTitleAr] = useState(offer?.titleAr ?? "");
  const [titleEn, setTitleEn] = useState(offer?.titleEn ?? "");
  const [summaryAr, setSummaryAr] = useState(offer?.summaryAr ?? "");
  const [summaryEn, setSummaryEn] = useState(offer?.summaryEn ?? "");
  const [enTitleTouched, setEnTitleTouched] = useState(Boolean(offer?.titleEn?.trim()));
  const [enSummaryTouched, setEnSummaryTouched] = useState(
    Boolean(offer?.summaryEn?.trim())
  );
  const [productId, setProductId] = useState(offer?.productId ?? "");
  const [audience, setAudience] = useState<OfferAudience>(
    offer?.audience === "public" || offer?.audience === "trader" || offer?.audience === "both"
      ? offer.audience
      : "both"
  );
  const [sortOrder, setSortOrder] = useState(offer?.sortOrder ?? 0);
  const [imagePath, setImagePath] = useState(offer?.imagePath ?? "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(offer?.imagePath ?? null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [extraCount, setExtraCount] = useState(0);
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty);

  const translateLabels = {
    translateSuggest: f.translateSuggest,
    translatePending: f.translatePending,
    translateFailed: f.translateFailed,
  };
  const { suggesting, error: translateError, runSuggest, scheduleSuggest } =
    useSuggestEnglish(translateLabels);

  const productName = (p: { nameEn: string; nameAr: string }) =>
    (locale === "ar" ? p.nameAr || p.nameEn : p.nameEn || p.nameAr) || "—";

  const previewTitle =
    (locale === "ar" ? titleAr || titleEn : titleEn || titleAr).trim() || "—";
  const previewSummary =
    (locale === "ar" ? summaryAr || summaryEn : summaryEn || summaryAr).trim() ||
    "—";
  const linked = products.find((p) => p.id === productId);
  const slugPreview = offer?.slug || offerSlugCandidate(titleAr, titleEn);
  const gallery = (offer?.gallery ?? []).filter((frame) => !removed.includes(frame.path));
  const audienceLabel = {
    trader: f.offerAudienceTrader,
    public: f.offerAudiencePublic,
    both: f.offerAudienceBoth,
  }[audience];
  const hasPicture = Boolean(previewUrl) || gallery.length > 0 || extraCount > 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_min(20rem,100%)]">
      <div className="space-y-6">
        <form
          action={action}
          className="max-w-2xl space-y-4"
          encType="multipart/form-data"
          onChange={() => setDirty(true)}
        >
          {offer ? <input type="hidden" name="id" value={offer.id} /> : null}
          <input type="hidden" name="imagePath" value={imagePath} />
          <input type="hidden" name="sortOrder" value={String(sortOrder)} />
          {removed.map((path) => (
            <input key={path} type="hidden" name="removeGallery" value={path} />
          ))}

          <div className="space-y-2">
            <p className="text-xs text-[color:var(--rad-tx3)]">{f.slug}</p>
            <p className="rad-mono text-sm text-[color:var(--rad-tx)]">
              <bdi dir="ltr">{slugPreview}</bdi>
            </p>
            <p className="text-xs text-[color:var(--rad-tx3)]">
              {offer ? f.slugLockedHint : f.slugAutoHint}
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[color:var(--rad-tx)]">
              {f.offerAudience}
            </legend>
            <p className="text-xs text-[color:var(--rad-tx3)]">{f.offerAudienceHelp}</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {AUDIENCES.map((value) => {
                const selected = audience === value;
                const label =
                  value === "trader"
                    ? f.offerAudienceTrader
                    : value === "public"
                      ? f.offerAudiencePublic
                      : f.offerAudienceBoth;
                return (
                  <label
                    key={value}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-center rounded-[12px] border px-3 text-sm transition-[border-color,background-color] duration-200 ease-out motion-reduce:transition-none focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[color:var(--rad-ac)]",
                      selected
                        ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-surface3)] text-[color:var(--rad-tx)]"
                        : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
                    )}
                  >
                    <input
                      type="radio"
                      name="audience"
                      value={value}
                      checked={selected}
                      onChange={() => {
                        setDirty(true);
                        setAudience(value);
                      }}
                      className="sr-only"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <p className="text-xs text-[color:var(--rad-tx3)]">{f.translateDraftHint}</p>
          {translateError ? (
            <p role="alert" className={formErrorClass}>
              {translateError}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={f.titleAr}>
              <Input
                name="titleAr"
                dir="rtl"
                value={titleAr}
                onChange={(e) => {
                  const v = e.target.value;
                  setDirty(true);
                  setTitleAr(v);
                  scheduleSuggest("title", v, setTitleEn, enTitleTouched, 900);
                }}
              />
            </Field>
            <div className="space-y-1.5">
              <Field label={f.titleEn}>
                <Input
                  name="titleEn"
                  dir="ltr"
                  value={titleEn}
                  onChange={(e) => {
                    setDirty(true);
                    setEnTitleTouched(true);
                    setTitleEn(e.target.value);
                  }}
                />
              </Field>
              <SuggestEnButton
                labels={translateLabels}
                suggesting={suggesting}
                disabled={!titleAr.trim()}
                onClick={() => {
                  setEnTitleTouched(false);
                  runSuggest(
                    titleAr,
                    (text) => {
                      setTitleEn(text);
                      setEnTitleTouched(false);
                    },
                    false
                  );
                }}
              />
            </div>
          </div>

          <Field label={f.summaryAr}>
            <Textarea
              name="summaryAr"
              rows={4}
              dir="rtl"
              value={summaryAr}
              onChange={(e) => {
                const v = e.target.value;
                setDirty(true);
                setSummaryAr(v);
                scheduleSuggest("summary", v, setSummaryEn, enSummaryTouched, 1100);
              }}
            />
          </Field>
          <div className="space-y-1.5">
            <Field label={f.summaryEn}>
              <Textarea
                name="summaryEn"
                rows={4}
                dir="ltr"
                value={summaryEn}
                onChange={(e) => {
                  setDirty(true);
                  setEnSummaryTouched(true);
                  setSummaryEn(e.target.value);
                }}
              />
            </Field>
            <SuggestEnButton
              labels={translateLabels}
              suggesting={suggesting}
              disabled={!summaryAr.trim()}
              onClick={() => {
                setEnSummaryTouched(false);
                runSuggest(
                  summaryAr,
                  (text) => {
                    setSummaryEn(text);
                    setEnSummaryTouched(false);
                  },
                  false
                );
              }}
            />
          </div>

          <Field label={f.offerCover}>
            <div className="space-y-3">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt=""
                  className="aspect-[16/9] w-full max-w-md rounded-[14px] border border-[color:var(--rad-bd)] object-cover transition-opacity duration-200 motion-reduce:transition-none"
                />
              ) : (
                <div className="flex aspect-[16/9] w-full max-w-md items-center justify-center rounded-[14px] border border-dashed border-[color:var(--rad-bd)] bg-[color:var(--rad-surface3)] text-sm text-[color:var(--rad-tx3)]">
                  {locale === "ar" ? "لا صورة بعد" : "No image yet"}
                </div>
              )}
              <Input
                name="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  setDirty(true);
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setPreviewUrl(URL.createObjectURL(file));
                }}
              />
              <p className="text-xs text-[color:var(--rad-tx3)]">{f.offerPlateNote}</p>
              {imagePath || previewUrl ? (
                <label className="flex min-h-11 items-center gap-2 text-sm text-[color:var(--rad-tx2)]">
                  <input
                    type="checkbox"
                    name="clearImage"
                    value="1"
                    onChange={(e) => {
                      setDirty(true);
                      if (e.target.checked) {
                        setImagePath("");
                        setPreviewUrl(null);
                      }
                    }}
                  />
                  {locale === "ar" ? "إزالة الصورة" : "Remove image"}
                </label>
              ) : null}
            </div>
          </Field>

          <Field label={f.offerGallery}>
            <div className="space-y-3">
              {gallery.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {gallery.map((frame) => (
                    <li key={frame.path} className="space-y-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={frame.path}
                        alt=""
                        className={cn(
                          "size-16 rounded-[10px] border border-[color:var(--rad-bd)]",
                          frame.plate ? "ro-brand-stage object-contain p-1" : "object-cover"
                        )}
                      />
                      <label className="flex items-center gap-1 text-xs text-[color:var(--rad-tx3)]">
                        <input
                          type="checkbox"
                          checked={removed.includes(frame.path)}
                          onChange={(e) => {
                            setDirty(true);
                            setRemoved((current) =>
                              e.target.checked
                                ? [...current, frame.path]
                                : current.filter((path) => path !== frame.path)
                            );
                          }}
                        />
                        {locale === "ar" ? "إزالة" : "Remove"}
                      </label>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Input
                name="galleryFiles"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  setDirty(true);
                  setExtraCount(e.target.files?.length ?? 0);
                }}
              />
              <p className="text-xs text-[color:var(--rad-tx3)]">
                {f.offerGalleryHelp}
                {extraCount > 0
                  ? locale === "ar"
                    ? ` ${extraCount} عند الحفظ.`
                    : ` ${extraCount} on save.`
                  : ""}
              </p>
            </div>
          </Field>

          <Field label={f.linkedDeal}>
            <Select name="dealProposalId" defaultValue={offer?.dealProposalId ?? ""}>
              <option value="">{f.none}</option>
              {deals.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.reference} — {d.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={f.linkedProduct}>
            <Select
              name="productId"
              value={productId}
              onChange={(e) => {
                setDirty(true);
                setProductId(e.target.value);
              }}
            >
              <option value="">{f.none}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {productName(p)} ({p.slug})
                </option>
              ))}
            </Select>
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[color:var(--rad-tx)]">{f.sortOrder}</p>
            <p className="text-xs text-[color:var(--rad-tx3)]">{f.offerSortHelp}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rad-btn rad-gh rad-sm min-h-11 min-w-11"
                onClick={() => {
                  setDirty(true);
                  setSortOrder((n) => Math.max(0, n - 1));
                }}
              >
                {f.offerSortEarlier}
              </button>
              <bdi dir="ltr" className="min-w-10 text-center text-2xl font-semibold text-[color:var(--rad-tx)]">
                {sortOrder}
              </bdi>
              <button
                type="button"
                className="rad-btn rad-gh rad-sm min-h-11 min-w-11"
                onClick={() => {
                  setDirty(true);
                  setSortOrder((n) => Math.min(9999, n + 1));
                }}
              >
                {f.offerSortLater}
              </button>
            </div>
          </div>

          {state && !state.ok ? (
            <p role="alert" className={formErrorClass}>
              {state.error}
            </p>
          ) : null}
          <Button type="submit" loading={pending}>
            {offer ? f.saveOffer : f.createDraft}
          </Button>
        </form>

        {offer ? (
          <div className="space-y-3 rounded-[14px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-4">
            <p className="flex w-full flex-wrap items-center gap-2 text-sm text-[color:var(--rad-tx2)]">
              <span>{f.offerCurrentStatus}:</span>
              <Pill tone={offerPillTone(offer.status)}>
                {labels.status.offer[offer.status] ?? offer.status}
              </Pill>
              <span>{f.offerPublishNote}</span>
            </p>
            {statusError ? (
              <p role="alert" className={formErrorClass}>
                {publishErrorLabel(f, statusError)}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {(["published", "unpublished", "draft"] as const).map((status) => {
                const isCurrent = offer.status === status;
                if (isCurrent) {
                  return (
                    <Pill key={status} tone={offerPillTone(status)}>
                      {labels.status.offer[status] ?? status}
                    </Pill>
                  );
                }
                return (
                  <form
                    key={status}
                    className="space-y-2"
                    action={(fd) => {
                      startStatus(async () => {
                        setStatusError(null);
                        const result = await adminSetPublicOfferStatusAction(fd);
                        if (!result.ok) {
                          setStatusError(result.error);
                          return;
                        }
                        router.refresh();
                      });
                    }}
                  >
                    <input type="hidden" name="id" value={offer.id} />
                    <input type="hidden" name="status" value={status} />
                    {status === "published" && !offer.productId && !hasPicture ? (
                      <label className="mb-2 flex max-w-xs items-start gap-2 text-xs text-[color:var(--rad-tx3)]">
                        <input type="checkbox" name="plateAck" className="mt-0.5" />
                        <span>
                          <span className="font-medium text-[color:var(--rad-tx)]">
                            {f.plateAck}
                          </span>
                          <span className="mt-0.5 block">{f.plateAckHelp}</span>
                        </span>
                      </label>
                    ) : null}
                    <button
                      type="submit"
                      className="rad-btn rad-gh rad-sm min-h-11"
                      disabled={statusPending}
                    >
                      {fmt(f.setStatusTo, {
                        status: labels.status.offer[status] ?? status,
                      })}
                    </button>
                  </form>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      <aside className="sticky top-24 h-fit self-start space-y-3 rounded-[14px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-4 shadow-[var(--rad-sh)]">
        <h2
          className="text-sm font-semibold"
          style={{ color: "var(--rad-tx)", fontFamily: "var(--rad-font, inherit)" }}
        >
          {labels.livePreview}
        </h2>
        <div className="overflow-hidden rounded-[12px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)]">
          <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-[color:var(--rad-surface3)] text-xs text-[color:var(--rad-tx3)]">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt=""
                className="absolute inset-0 size-full object-cover transition-opacity duration-200 motion-reduce:transition-none"
              />
            ) : (
              linked ? productName(linked) : previewTitle
            )}
          </div>
          <div className="space-y-2 bg-[color:var(--rad-surface)] p-3">
            <p className="text-xs text-[color:var(--rad-ac)]">{audienceLabel}</p>
            <p className="font-display text-lg font-semibold text-[color:var(--rad-tx)]">
              {previewTitle}
            </p>
            <p className="line-clamp-3 text-sm text-[color:var(--rad-tx2)]">
              {previewSummary}
            </p>
            {offer ? (
              <Pill tone={offerPillTone(offer.status)}>
                {labels.status.offer[offer.status] ?? offer.status}
              </Pill>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}
