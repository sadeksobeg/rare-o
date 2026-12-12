"use client";

import {
  adminSetPublicOfferStatusAction,
  adminDeletePublicOfferAction,
  adminUpsertPublicOfferAction,
} from "@/app/deal-actions";
import type { ActionResult } from "@/app/actions";
import { SuggestEnButton, useSuggestEnglish } from "@/components/admin/suggest-en";
import { OfferTemplateCard, type OfferCardData } from "@/components/offers/offer-template-card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui-kit/field";
import { Modal } from "@/components/ui-kit/modal";
import { Pill } from "@/components/ui-kit/pill";
import { SegControl } from "@/components/ui-kit/seg-control";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { liveStateTone, offerAdminCopy, offerErrorText } from "@/lib/offers/admin-copy";
import type { OfferAudience, OfferFrame } from "@/lib/offers/gallery";
import { offerSlugCandidate } from "@/lib/offers/slug";
import {
  OFFER_TEMPLATE_INFO,
  OFFER_TEMPLATES,
  offerTemplateOf,
  type OfferTemplate,
} from "@/lib/offers/templates";
import { parseOfferHighlights } from "@/lib/offers/window";
import { isFixtureOffer } from "@/lib/offers/fixtures";
import { adminOfferState } from "@/lib/offers/admin-state";
import { offerSides, offerStockLeft } from "@/lib/offers/sold-out";
import { storyCopy } from "@/lib/storefront/story-copy";
import { formErrorClass } from "@/lib/ui/form-classes";
import { fmt } from "@/lib/ui/trader-labels";
import { useUnsavedGuard } from "@/lib/ui/use-unsaved-guard";
import { cn } from "@/lib/utils";
import { Maximize2, Trash2 } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import {
  coercePlatformCurrency,
  PLATFORM_CURRENCY_CODES,
  type PlatformCurrencyCode,
} from "@/lib/catalog/currency";
import { compressFileInput } from "@/lib/catalog/client-compress";
import { UPLOAD_LIMIT_MB } from "@/lib/catalog/upload-copy";

const initial: ActionResult | null = null;

/**
 * A save that never reaches the server (connection dropped, request too large)
 * used to throw and blank the editor. Say what happened instead; a redirect
 * after creating a draft still goes through.
 */
async function saveOffer(prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    return await adminUpsertPublicOfferAction(prev, fd);
  } catch (e) {
    unstable_rethrow(e);
    const message = e instanceof Error ? e.message : "";
    return {
      ok: false,
      error: /body exceeded|too large|413/i.test(message) ? "OFFER_TOO_LARGE" : "OFFER_NETWORK",
    };
  }
}

const AUDIENCES: OfferAudience[] = ["trader", "public", "both"];

/** ISO → value for <input type="datetime-local"> in the device's zone. */
function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toIso(local: string): string {
  if (!local) return "";
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function untilText(local: string, locale: Locale): string | null {
  if (!local) return null;
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return null;
  const date = new Intl.DateTimeFormat(`${locale}-u-nu-latn-ca-gregory`, {
    day: "numeric",
    month: "long",
  }).format(d);
  return locale === "ar" ? `حتى ${date}` : `Until ${date}`;
}

function Section({
  title,
  help,
  children,
  aside,
}: {
  title: string;
  help?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-[14px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-[color:var(--rad-tx)]">{title}</h2>
          {help ? <p className="mt-1 text-xs text-[color:var(--rad-tx3)]">{help}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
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
    template?: string;
    startsAt?: string | null;
    endsAt?: string | null;
    badgeAr?: string;
    badgeEn?: string;
    highlightsAr?: string;
    highlightsEn?: string;
    imageAltAr?: string;
    imageAltEn?: string;
    countdown?: boolean;
    endsWhenSoldOut?: boolean;
    traderPrice?: number | null;
    traderCurrency?: string | null;
  };
  deals: Array<{ id: string; reference: string; title: string }>;
  products: Array<{
    id: string;
    slug: string;
    nameEn: string;
    nameAr: string;
    image?: string | null;
    stockQuantity?: number | null;
    stockOffer?: number;
    wholesaleFromOffer?: boolean;
  }>;
  labels: Dictionary["adminUi"];
  locale: Locale;
}) {
  const f = labels.form;
  const copy = offerAdminCopy(locale);
  const [state, action, pending] = useActionState(saveOffer, initial);
  const router = useRouter();
  const [statusPending, startStatus] = useTransition();
  const [statusError, setStatusError] = useState<string | null>(null);
  const [titleAr, setTitleAr] = useState(offer?.titleAr ?? "");
  const [titleEn, setTitleEn] = useState(offer?.titleEn ?? "");
  const [summaryAr, setSummaryAr] = useState(offer?.summaryAr ?? "");
  const [summaryEn, setSummaryEn] = useState(offer?.summaryEn ?? "");
  const [enTitleTouched, setEnTitleTouched] = useState(Boolean(offer?.titleEn?.trim()));
  const [enSummaryTouched, setEnSummaryTouched] = useState(Boolean(offer?.summaryEn?.trim()));
  const [productId, setProductId] = useState(offer?.productId ?? "");
  const [audience, setAudience] = useState<OfferAudience>(
    offer?.audience === "public" || offer?.audience === "trader" || offer?.audience === "both"
      ? offer.audience
      : "both"
  );
  const [sortOrder, setSortOrder] = useState(offer?.sortOrder ?? 0);
  const [imagePath, setImagePath] = useState(offer?.imagePath ?? "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(offer?.imagePath ?? null);
  const [previewPlate, setPreviewPlate] = useState(offer?.imagePlate === true);
  const [removed, setRemoved] = useState<string[]>([]);
  const [extraCount, setExtraCount] = useState(0);
  const [template, setTemplate] = useState<OfferTemplate>(offerTemplateOf(offer?.template));
  const [badgeAr, setBadgeAr] = useState(offer?.badgeAr ?? "");
  const [badgeEn, setBadgeEn] = useState(offer?.badgeEn ?? "");
  const [highlightsAr, setHighlightsAr] = useState(offer?.highlightsAr ?? "");
  const [highlightsEn, setHighlightsEn] = useState(offer?.highlightsEn ?? "");
  const [imageAltAr, setImageAltAr] = useState(offer?.imageAltAr ?? "");
  const [imageAltEn, setImageAltEn] = useState(offer?.imageAltEn ?? "");
  const [countdown, setCountdown] = useState(offer?.countdown === true);
  const [endsWhenSoldOut, setEndsWhenSoldOut] = useState(offer?.endsWhenSoldOut === true);
  const [traderPrice, setTraderPrice] = useState(
    offer?.traderPrice != null ? String(offer.traderPrice) : ""
  );
  const [traderCurrency, setTraderCurrency] = useState<PlatformCurrencyCode>(
    coercePlatformCurrency(offer?.traderCurrency)
  );
  const [pickError, setPickError] = useState<string | null>(null);
  const [shrinking, setShrinking] = useState(0);
  const limitBytes = UPLOAD_LIMIT_MB.image * 1024 * 1024;
  /** A picture still too large after shrinking is named before the form is sent. */
  const tooBig = (files: File[]) => {
    const big = files.find((file) => file.size > limitBytes);
    return big ? `${big.name}: ${copy.errors.OFFER_IMAGE_SIZE}` : null;
  };
  // Filled after mount: the device's zone is only known in the browser.
  const [startsLocal, setStartsLocal] = useState("");
  const [endsLocal, setEndsLocal] = useState("");
  const [previewLocale, setPreviewLocale] = useState<Locale>(locale);
  const [bigPreview, setBigPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty);

  useEffect(() => {
    setStartsLocal(toLocalInput(offer?.startsAt));
    setEndsLocal(toLocalInput(offer?.endsAt));
  }, [offer?.startsAt, offer?.endsAt]);

  // After a successful save the page data is fresh, so the form is clean again.
  useEffect(() => {
    if (state?.ok) {
      setDirty(false);
      router.refresh();
    }
  }, [state, router]);

  const translateLabels = {
    translateSuggest: f.translateSuggest,
    translatePending: f.translatePending,
    translateFailed: f.translateFailed,
  };
  const { suggesting, error: translateError, runSuggest, scheduleSuggest } =
    useSuggestEnglish(translateLabels);

  const productName = (p: { nameEn: string; nameAr: string }) =>
    (locale === "ar" ? p.nameAr || p.nameEn : p.nameEn || p.nameAr) || "—";

  const linked = products.find((p) => p.id === productId);
  const slugPreview = offer?.slug || offerSlugCandidate(titleAr, titleEn);
  const gallery = (offer?.gallery ?? []).filter((frame) => !removed.includes(frame.path));
  const hasPicture = Boolean(previewUrl) || gallery.length > 0 || extraCount > 0;
  const savedFixture = offer
    ? isFixtureOffer({ ...offer, product: linked ? { slug: linked.slug } : null })
    : false;
  const savedProduct = offer?.productId ? products.find((p) => p.id === offer.productId) : undefined;
  const savedLive = offer
    ? adminOfferState({
        ...offer,
        startsAt: offer.startsAt ? new Date(offer.startsAt) : null,
        endsAt: offer.endsAt ? new Date(offer.endsAt) : null,
        product: savedProduct ?? null,
      })
    : null;
  const linkedStock =
    linked && linked.stockOffer !== undefined && linked.wholesaleFromOffer !== undefined
      ? { stockQuantity: linked.stockQuantity ?? null, stockOffer: linked.stockOffer, wholesaleFromOffer: linked.wholesaleFromOffer }
      : null;
  const savedAudience: OfferAudience =
    offer?.audience === "trader" || offer?.audience === "public" ? offer.audience : "both";
  const savedHelp = !savedLive
    ? null
    : savedFixture
      ? copy.hiddenFixture
      : savedLive === "live"
        ? copy.liveFor[savedAudience]
        : copy.stateHelp[savedLive];

  const pick = (ar: string, en: string) => (previewLocale === "ar" ? ar || en : en || ar).trim();
  const previewFrame = previewUrl || gallery[0]?.path || linked?.image || null;
  const preview: OfferCardData = {
    id: offer?.id ?? "new",
    template,
    title: pick(titleAr, titleEn) || (previewLocale === "ar" ? "عنوان العرض" : "Offer title"),
    summary: pick(summaryAr, summaryEn),
    badge: pick(badgeAr, badgeEn),
    highlights: parseOfferHighlights(pick(highlightsAr, highlightsEn)),
    imagePath: previewFrame,
    plate: previewUrl ? previewPlate : (gallery[0]?.plate ?? false),
    imageAlt: pick(imageAltAr, imageAltEn),
    untilLabel: untilText(endsLocal, previewLocale),
  };
  const story = storyCopy(previewLocale);
  const renderPreview = (wide: boolean) => (
    <div
      lang={previewLocale}
      dir={previewLocale === "ar" ? "rtl" : "ltr"}
      className={cn(
        "rounded-[12px] bg-[color:var(--sand-100)] text-[color:var(--ink-950)]",
        wide ? "w-full p-6 md:p-10" : "p-4"
      )}
      data-offer-preview={wide ? "wide" : "narrow"}
    >
      <OfferTemplateCard
        offer={{ ...preview, id: `${preview.id}-${wide ? "w" : "n"}` }}
        index={0}
        locale={previewLocale}
        seal={story.offers.seal}
        cta={previewLocale === "ar" ? "عرض التفاصيل" : "View details"}
        headingLevel={3}
      />
    </div>
  );

  const fillStarter = () => {
    const s = OFFER_TEMPLATE_INFO[template].starter;
    setDirty(true);
    if (!badgeAr.trim()) setBadgeAr(s.badge.ar);
    if (!badgeEn.trim()) setBadgeEn(s.badge.en);
    if (!highlightsAr.trim()) setHighlightsAr(s.highlights.ar);
    if (!highlightsEn.trim()) setHighlightsEn(s.highlights.en);
  };

  const windowError =
    startsLocal && endsLocal && new Date(endsLocal).getTime() <= new Date(startsLocal).getTime()
      ? copy.errors.OFFER_WINDOW_ORDER
      : null;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0 space-y-5">
        {offer && savedLive ? (
          <div
            className="space-y-3 rounded-[14px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-4"
            data-offer-status=""
          >
            <div className="flex flex-wrap items-center gap-2 text-sm text-[color:var(--rad-tx2)]">
              <span>{f.offerCurrentStatus}:</span>
              <Pill tone={liveStateTone(savedLive)}>{copy.states[savedLive]}</Pill>
              <span className="text-xs text-[color:var(--rad-tx3)]">{savedHelp}</span>
            </div>
            {statusError ? (
              <p role="alert" className={formErrorClass}>
                {offerErrorText(copy, statusError)}
              </p>
            ) : null}
            {dirty ? (
              <p className="text-xs text-[color:var(--rad-tx2)]" role="status">
                {copy.unsavedBeforeStatus}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {(["published", "unpublished", "draft"] as const).map((status) => {
                if (offer.status === status) return null;
                return (
                  <form
                    key={status}
                    className="flex flex-wrap items-center gap-2"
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
                      <label className="flex max-w-xs items-start gap-2 text-xs text-[color:var(--rad-tx3)]">
                        <input type="checkbox" name="plateAck" className="mt-0.5" />
                        <span>
                          <span className="font-medium text-[color:var(--rad-tx)]">{f.plateAck}</span>
                          <span className="mt-0.5 block">{f.plateAckHelp}</span>
                        </span>
                      </label>
                    ) : null}
                    <button
                      type="submit"
                      className={cn(
                        "rad-btn rad-sm min-h-11",
                        status === "published" ? "rad-pri" : "rad-gh"
                      )}
                      disabled={statusPending || dirty}
                    >
                      {fmt(f.setStatusTo, { status: labels.status.offer[status] ?? status })}
                    </button>
                  </form>
                );
              })}
              {/* Own form: deleting must not upload the editor's pictures. */}
              <form action={adminDeletePublicOfferAction} className="ms-auto">
                <input type="hidden" name="id" value={offer.id} />
                <button
                  type="submit"
                  className="rad-btn rad-dng rad-sm min-h-11"
                  disabled={statusPending}
                  onClick={(e) => {
                    if (!window.confirm(fmt(copy.deleteConfirm, { title: offer.titleAr || offer.titleEn || offer.slug }))) {
                      e.preventDefault();
                    } else {
                      setDirty(false);
                    }
                  }}
                >
                  <Trash2 width={15} height={15} strokeWidth={1.5} aria-hidden />
                  {copy.deleteOffer}
                </button>
              </form>
            </div>
          </div>
        ) : null}

        <form
          action={action}
          className="space-y-5"
          onChange={() => setDirty(true)}
        >
          {offer ? <input type="hidden" name="id" value={offer.id} /> : null}
          <input type="hidden" name="imagePath" value={imagePath} />
          <input type="hidden" name="sortOrder" value={String(sortOrder)} />
          <input type="hidden" name="template" value={template} />
          <input type="hidden" name="startsAt" value={toIso(startsLocal)} />
          <input type="hidden" name="endsAt" value={toIso(endsLocal)} />
          <input type="hidden" name="countdown" value={countdown && endsLocal ? "1" : "0"} />
          <input type="hidden" name="endsWhenSoldOut" value={endsWhenSoldOut && linked ? "1" : "0"} />
          {removed.map((path) => (
            <input key={path} type="hidden" name="removeGallery" value={path} />
          ))}

          <Section
            title={copy.secLook}
            help={copy.secLookHelp}
            aside={
              <button type="button" className="rad-btn rad-gh rad-sm min-h-11" onClick={fillStarter}>
                {copy.starterFill}
              </button>
            }
          >
            <div role="radiogroup" aria-label={copy.secLook} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {OFFER_TEMPLATES.map((key) => {
                const info = OFFER_TEMPLATE_INFO[key];
                const selected = template === key;
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex cursor-pointer flex-col gap-2 rounded-[12px] border p-2.5 transition-[border-color,background-color] duration-200 ease-out motion-reduce:transition-none focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[color:var(--rad-ac)]",
                      selected
                        ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-surface3)]"
                        : "border-[color:var(--rad-bd)] hover:border-[color:var(--rad-bd2)]"
                    )}
                    data-offer-template-option={key}
                  >
                    <input
                      type="radio"
                      name="templateChoice"
                      value={key}
                      checked={selected}
                      onChange={() => setTemplate(key)}
                      className="sr-only"
                    />
                    <span className={`ro-tpl-swatch ro-tpl-swatch--${key}`} aria-hidden>
                      <i className="is-pic" />
                      <span className="is-lines">
                        <i />
                        <i />
                        <i />
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-[color:var(--rad-tx)]">
                      {info.name[locale]}
                    </span>
                    <span className="text-xs leading-relaxed text-[color:var(--rad-tx3)]">
                      {info.use[locale]}
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-[color:var(--rad-tx3)]">{copy.starterHelp}</p>
          </Section>

          <Section title={copy.secWords} help={f.translateDraftHint}>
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
                  maxLength={200}
                  value={titleAr}
                  onChange={(e) => {
                    const v = e.target.value;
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
                    maxLength={200}
                    value={titleEn}
                    onChange={(e) => {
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
                maxLength={5000}
                value={summaryAr}
                onChange={(e) => {
                  const v = e.target.value;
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
                  maxLength={5000}
                  value={summaryEn}
                  onChange={(e) => {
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

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={copy.badgeAr} hint={copy.badgeHelp}>
                <Input name="badgeAr" dir="rtl" maxLength={60} value={badgeAr} onChange={(e) => setBadgeAr(e.target.value)} />
              </Field>
              <Field label={copy.badgeEn}>
                <Input name="badgeEn" dir="ltr" maxLength={60} value={badgeEn} onChange={(e) => setBadgeEn(e.target.value)} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={copy.highlightsAr} hint={copy.highlightsHelp}>
                <Textarea
                  name="highlightsAr"
                  rows={4}
                  dir="rtl"
                  maxLength={800}
                  value={highlightsAr}
                  onChange={(e) => setHighlightsAr(e.target.value)}
                />
              </Field>
              <Field label={copy.highlightsEn}>
                <Textarea
                  name="highlightsEn"
                  rows={4}
                  dir="ltr"
                  maxLength={800}
                  value={highlightsEn}
                  onChange={(e) => setHighlightsEn(e.target.value)}
                />
              </Field>
            </div>
          </Section>

          <Section title={copy.secPictures} help={copy.secPicturesHelp}>
            <Field label={copy.cover}>
              <div className="space-y-3">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt=""
                    className={cn(
                      "aspect-[16/9] w-full max-w-md rounded-[14px] border border-[color:var(--rad-bd)]",
                      previewPlate ? "ro-brand-stage object-contain p-2" : "object-cover"
                    )}
                  />
                ) : (
                  <div className="flex aspect-[16/9] w-full max-w-md items-center justify-center rounded-[14px] border border-dashed border-[color:var(--rad-bd)] bg-[color:var(--rad-surface3)] text-sm text-[color:var(--rad-tx3)]">
                    {copy.coverNone}
                  </div>
                )}
                <Input
                  name="imageFile"
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const field = e.currentTarget;
                    if (!field.files?.[0]) return;
                    setPreviewPlate(false);
                    setPreviewUrl(URL.createObjectURL(field.files[0]));
                    // Shrink in the browser so a phone photo is small when the form is sent.
                    setShrinking((n) => n + 1);
                    const [file] = await compressFileInput(field);
                    setShrinking((n) => n - 1);
                    setPickError(tooBig(file ? [file] : []));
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
                        if (e.target.checked) {
                          setImagePath("");
                          setPreviewUrl(null);
                        }
                      }}
                    />
                    {copy.coverRemove}
                  </label>
                ) : null}
              </div>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={copy.altAr} hint={copy.altHelp}>
                <Input name="imageAltAr" dir="rtl" maxLength={200} value={imageAltAr} onChange={(e) => setImageAltAr(e.target.value)} />
              </Field>
              <Field label={copy.altEn}>
                <Input name="imageAltEn" dir="ltr" maxLength={200} value={imageAltEn} onChange={(e) => setImageAltEn(e.target.value)} />
              </Field>
            </div>

            <Field label={f.offerGallery}>
              <div className="space-y-3">
                {(offer?.gallery ?? []).length > 0 ? (
                  <ul className="flex flex-wrap gap-3">
                    {(offer?.gallery ?? []).map((frame, i) => {
                      const isRemoved = removed.includes(frame.path);
                      return (
                        <li key={frame.path} className="space-y-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={frame.path}
                            alt=""
                            className={cn(
                              "size-20 rounded-[10px] border border-[color:var(--rad-bd)]",
                              frame.plate ? "ro-brand-stage object-contain p-1" : "object-cover",
                              isRemoved && "opacity-40"
                            )}
                          />
                          <label className="flex min-h-11 items-center gap-1.5 text-xs text-[color:var(--rad-tx3)]">
                            <input
                              type="checkbox"
                              checked={isRemoved}
                              aria-label={`${copy.galleryRemove} ${i + 1}`}
                              onChange={(e) => {
                                setRemoved((current) =>
                                  e.target.checked
                                    ? [...current, frame.path]
                                    : current.filter((path) => path !== frame.path)
                                );
                              }}
                            />
                            {copy.galleryRemove}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                <Input
                  name="galleryFiles"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={async (e) => {
                    const field = e.currentTarget;
                    setExtraCount(field.files?.length ?? 0);
                    setShrinking((n) => n + 1);
                    const files = await compressFileInput(field);
                    setShrinking((n) => n - 1);
                    setPickError(tooBig(files));
                  }}
                />
                <p className="text-xs text-[color:var(--rad-tx3)]">
                  {f.offerGalleryHelp}
                  {extraCount > 0 ? ` ${copy.galleryOnSave(extraCount)}` : ""}
                </p>
              </div>
            </Field>
          </Section>

          <Section title={copy.secWhen} help={copy.whenHelp}>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-[color:var(--rad-tx)]">{f.offerAudience}</legend>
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
                        onChange={() => setAudience(value)}
                        className="sr-only"
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {audience !== "public" ? (
              <div className="space-y-2" data-offer-trader-price="">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
                  <Field label={copy.traderPrice} hint={copy.traderPriceHelp}>
                    <Input
                      name="traderPrice"
                      inputMode="decimal"
                      dir="ltr"
                      autoComplete="off"
                      placeholder={copy.traderPricePlaceholder}
                      value={traderPrice}
                      onChange={(e) => setTraderPrice(e.target.value)}
                    />
                  </Field>
                  <Field label={copy.traderCurrency}>
                    <Select
                      name="traderCurrency"
                      dir="ltr"
                      value={traderCurrency}
                      onChange={(e) => setTraderCurrency(coercePlatformCurrency(e.target.value))}
                    >
                      {PLATFORM_CURRENCY_CODES.map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </div>
            ) : (
              // Hidden from traders: keep the stored price untouched.
              <>
                <input type="hidden" name="traderPrice" value={traderPrice} />
                <input type="hidden" name="traderCurrency" value={traderCurrency} />
              </>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={copy.startsAt}>
                <Input
                  type="datetime-local"
                  dir="ltr"
                  value={startsLocal}
                  onChange={(e) => setStartsLocal(e.target.value)}
                />
              </Field>
              <Field label={copy.endsAt} error={windowError ?? undefined}>
                <Input
                  type="datetime-local"
                  dir="ltr"
                  value={endsLocal}
                  aria-invalid={windowError ? true : undefined}
                  onChange={(e) => setEndsLocal(e.target.value)}
                />
              </Field>
            </div>
            {startsLocal || endsLocal ? (
              <button
                type="button"
                className="rad-btn rad-gh rad-sm min-h-11"
                onClick={() => {
                  setDirty(true);
                  setStartsLocal("");
                  setEndsLocal("");
                }}
              >
                {copy.clear}
              </button>
            ) : null}
            <label className="flex min-h-11 flex-wrap items-center gap-2 text-sm text-[color:var(--rad-tx2)]">
              <input type="checkbox" checked={countdown} onChange={(e) => setCountdown(e.target.checked)} />
              {copy.countdown}
              {countdown && !endsLocal ? (
                <span className="text-xs text-[color:var(--rad-tx3)]">· {copy.countdownNeedsEnd}</span>
              ) : null}
            </label>
          </Section>

          <Section title={copy.secLinks}>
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
              <Select name="productId" value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">{f.none}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {productName(p)} ({p.slug})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="space-y-1.5" data-offer-soldout="">
              <label className="flex min-h-11 items-center gap-2 text-sm text-[color:var(--rad-tx2)]">
                <input
                  type="checkbox"
                  checked={endsWhenSoldOut && Boolean(linked)}
                  disabled={!linked}
                  aria-describedby="offer-soldout-help"
                  onChange={(e) => {
                    setDirty(true);
                    setEndsWhenSoldOut(e.target.checked);
                  }}
                />
                {copy.endsWhenSoldOut}
              </label>
              <div id="offer-soldout-help" className="space-y-0.5 text-xs text-[color:var(--rad-tx3)]">
                {!linked || !linkedStock ? (
                  <p>{copy.soldOutNeedsProduct}</p>
                ) : linkedStock.stockQuantity == null ? (
                  <p>{copy.soldOutUntracked}</p>
                ) : (
                  <>
                    <p>{copy.soldOutHelp}</p>
                    {offerSides(audience).map((side) => {
                      const left = offerStockLeft(linkedStock, side) ?? 0;
                      return (
                        <p key={side} className={left <= 0 && endsWhenSoldOut ? "font-medium text-[color:var(--rad-warn)]" : undefined}>
                          {side === "public" ? copy.stockLeftPublic : copy.stockLeftTrader}{" "}
                          <bdi dir="ltr" className="tabular-nums">{left}</bdi>
                          {left <= 0 && endsWhenSoldOut ? ` · ${copy.soldOutNow}` : ""}
                        </p>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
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
            <div className="space-y-1">
              <p className="text-xs text-[color:var(--rad-tx3)]">{f.slug}</p>
              <p className="rad-mono text-sm text-[color:var(--rad-tx)]">
                <bdi dir="ltr">{slugPreview || "—"}</bdi>
              </p>
              <p className="text-xs text-[color:var(--rad-tx3)]">{offer ? f.slugLockedHint : f.slugAutoHint}</p>
            </div>
          </Section>

          {pickError ? (
            <p role="alert" className={formErrorClass}>
              {pickError}
            </p>
          ) : null}
          {state && !state.ok ? (
            <p role="alert" className={formErrorClass}>
              {offerErrorText(copy, state.error)}
            </p>
          ) : null}
          <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-[14px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-3 shadow-[var(--rad-sh)]">
            <Button type="submit" loading={pending || shrinking > 0} disabled={Boolean(windowError) || Boolean(pickError) || shrinking > 0}>
              {offer ? f.saveOffer : f.createDraft}
            </Button>
          </div>
        </form>
      </div>

      <aside
        className="h-fit space-y-3 self-start rounded-[14px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-4 shadow-[var(--rad-sh)] xl:sticky xl:top-24"
        aria-label={copy.preview}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[color:var(--rad-tx)]">{copy.preview}</h2>
          <button
            type="button"
            className="rad-ib"
            aria-label={locale === "ar" ? "معاينة بعرض المتجر الكامل" : "Preview at full store width"}
            onClick={() => setBigPreview(true)}
          >
            <Maximize2 width={16} height={16} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <SegControl
          aria-label={copy.previewLocale}
          value={previewLocale}
          onChange={(v) => setPreviewLocale(v === "en" ? "en" : "ar")}
          items={[
            { value: "ar", label: "العربية" },
            { value: "en", label: "English" },
          ]}
        />
        {renderPreview(false)}
      </aside>

      <Modal
        open={bigPreview}
        onClose={() => setBigPreview(false)}
        title={copy.preview}
        className="!w-[min(1100px,96vw)] !max-w-[96vw]"
      >
        <div className="w-full max-h-[75vh] overflow-y-auto overflow-x-hidden">{renderPreview(true)}</div>
      </Modal>
    </div>
  );
}
