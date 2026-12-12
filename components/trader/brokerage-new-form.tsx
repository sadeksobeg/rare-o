"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck } from "lucide-react";
import { traderCreateBrokerageAction } from "@/app/brokerage-actions";
import type { ActionResult } from "@/app/actions";
import {
  BrokeragePhotoField,
  type BrokeragePhotoMeta,
} from "@/components/brokerage/photo-field";
import { Button } from "@/components/ui/button";
import { HelpField } from "@/components/trader/help-field";
import { Field, Input, Textarea } from "@/components/ui-kit/field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useUnsavedGuard } from "@/lib/ui/use-unsaved-guard";
import { cn } from "@/lib/utils";

const initial: ActionResult | null = null;
const DRAFT_KEY = "ro-trader-brokerage-draft";

type Labels = Dictionary["trader"];

type FormFields = {
  descriptionAr: string;
  modelNumber: string;
  statedPriceUsd: string;
  statedPriceCurrency: "USD" | "SYP";
  quantity: string;
  cityAr: string;
  placeNameAr: string;
  sellerContact: string;
  sourceUrl: string;
  budgetMinUsd: string;
  budgetMaxUsd: string;
  traderNotes: string;
};

type Draft = {
  step: number;
  form: FormFields;
  photosMeta: BrokeragePhotoMeta[];
};

const emptyForm = (): FormFields => ({
  descriptionAr: "",
  modelNumber: "",
  statedPriceUsd: "",
  statedPriceCurrency: "USD",
  quantity: "1",
  cityAr: "",
  placeNameAr: "",
  sellerContact: "",
  sourceUrl: "",
  budgetMinUsd: "",
  budgetMaxUsd: "",
  traderNotes: "",
});

const emptyDraft = (): Draft => ({
  step: 0,
  form: emptyForm(),
  photosMeta: [],
});

function isDirty(d: Draft) {
  const f = d.form;
  return Boolean(
    f.descriptionAr.trim() ||
      f.modelNumber.trim() ||
      f.statedPriceUsd.trim() ||
      f.statedPriceCurrency !== "USD" ||
      (f.quantity.trim() && f.quantity !== "1") ||
      f.cityAr.trim() ||
      f.placeNameAr.trim() ||
      f.sellerContact.trim() ||
      f.sourceUrl.trim() ||
      f.budgetMinUsd.trim() ||
      f.budgetMaxUsd.trim() ||
      f.traderNotes.trim() ||
      d.photosMeta.length > 0 ||
      d.step > 0
  );
}

export function BrokerageNewForm({
  locale,
  labels: t,
}: {
  locale: string;
  labels: Labels;
}) {
  const [state, action, pending] = useActionState(
    traderCreateBrokerageAction,
    initial
  );
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [hydrated, setHydrated] = useState(false);
  const [photosNeedReattach, setPhotosNeedReattach] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [navigating, setNavigating] = useState(false);

  const dirty = isDirty(draft);
  useUnsavedGuard(dirty && !(state?.ok));

  const steps = useMemo(
    () => [t.brokerageStepWhat, t.brokerageStepWhere, t.brokerageStepReview],
    [t]
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Draft>;
        const hadPhotos =
          Array.isArray(parsed.photosMeta) && parsed.photosMeta.length > 0;
        const merged = { ...emptyForm(), ...(parsed.form ?? {}) };
        if (merged.statedPriceCurrency !== "SYP") merged.statedPriceCurrency = "USD";
        setDraft({
          ...emptyDraft(),
          step: parsed.step ?? 0,
          form: merged,
          // File bytes cannot be restored from sessionStorage.
          photosMeta: [],
        });
        if (hadPhotos) setPhotosNeedReattach(true);
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (isDirty(draft)) {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } else {
        sessionStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      /* ignore */
    }
  }, [draft, hydrated]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]");
      if (!a || !isDirty(draft) || state?.ok) return;
      if (!window.confirm(t.wizardLeaveConfirm)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [draft, state?.ok, t.wizardLeaveConfirm]);

  useEffect(() => {
    if (!state?.ok || !state.data || typeof state.data !== "object") return;
    const id = (state.data as { id?: string }).id;
    if (!id || successId) return;
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setSuccessId(id);
  }, [state, successId]);

  useEffect(() => {
    if (!successId) return;
    const handle = window.setTimeout(() => {
      setNavigating(true);
      router.push(`/trader/brokerage/${successId}`);
    }, 1600);
    return () => window.clearTimeout(handle);
  }, [successId, router]);

  function update<K extends keyof FormFields>(key: K, value: string) {
    setDraft((d) => ({
      ...d,
      form: { ...d.form, [key]: value },
    }));
  }

  function setStep(next: number | ((s: number) => number)) {
    setDraft((d) => ({
      ...d,
      step: typeof next === "function" ? next(d.step) : next,
    }));
  }

  /** What is still missing on the current step, in plain words (shown instead of a silently disabled button). */
  function missing(): { key: string; text: string }[] {
    const out: { key: string; text: string }[] = [];
    if (draft.step === 0) {
      if (draft.form.descriptionAr.trim().length < 3) {
        out.push({ key: "descriptionAr", text: locale === "en" ? "Description of the piece (at least 3 characters)" : "وصف القطعة (3 أحرف على الأقل)" });
      }
      const price = Number(draft.form.statedPriceUsd);
      if (!Number.isFinite(price) || price <= 0) {
        out.push({
          key: "statedPriceUsd",
          text:
            draft.form.statedPriceCurrency === "SYP"
              ? locale === "en" ? "Price in Syrian lira (a number above zero)" : "السعر بالليرة السورية (رقم أكبر من صفر)"
              : locale === "en" ? "Price in US dollars (a number above zero)" : "السعر بالدولار (رقم أكبر من صفر)",
        });
      }
      const qty = Number(draft.form.quantity);
      if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < 1) {
        out.push({ key: "quantity", text: locale === "en" ? "Quantity (a whole number, 1 or more)" : "الكمية (رقم صحيح من 1 فأعلى)" });
      }
    }
    if (draft.step === 1 && draft.form.cityAr.trim().length < 2) {
      out.push({ key: "cityAr", text: locale === "en" ? "City where the piece is" : "المدينة التي توجد فيها القطعة" });
    }
    return out;
  }
  function canNext() {
    return missing().length === 0;
  }
  const [showMissing, setShowMissing] = useState(false);
  function tryNext() {
    if (!canNext()) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    setStep((s) => s + 1);
  }

  const { step, form } = draft;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] px-3.5 py-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-[color:var(--rad-ac)] text-white">
          <ShieldCheck className="size-4" strokeWidth={1.5} aria-hidden />
        </span>
        <p className="min-w-0 text-[13px] leading-relaxed text-[color:var(--rad-tx)]">
          <span className="font-semibold">{locale === "en" ? "Secure payment through us before the inspection." : "دفع آمن من خلالنا قبل المعاينة."}</span>{" "}
          <span className="text-[color:var(--rad-tx3)]">
            {locale === "en"
              ? "The price you enter is the price of the piece. We inspect it next, and buy only if the score is above 60."
              : "السعر الذي تدخله هو سعر القطعة. نعاين بعدها، ونشتري فقط إذا تجاوز السكور 60."}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2" aria-label={t.brokerageWizardTitle}>
        {steps.map((label, i) => (
          <div key={label} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
            <div
              className={cn(
                "flex size-8 items-center justify-center rounded-full text-xs font-semibold",
                i < step
                  ? "bg-[var(--ro-plum-900)] text-[var(--ro-sand-50)]"
                  : i === step
                    ? "bg-[var(--ro-ink-950)] text-[var(--ro-sand-50)]"
                    : "bg-[var(--ro-sand-200)] text-ro-muted"
              )}
            >
              {i < step ? (
                <Check className="size-4" strokeWidth={2} aria-hidden />
              ) : (
                i + 1
              )}
            </div>
            <span
              className={cn(
                "text-[11px] leading-tight",
                i === step ? "font-semibold text-ro-ink" : "text-ro-muted"
              )}
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      <form
        action={action}
        encType="multipart/form-data"
        className="rad-card space-y-4 p-4 sm:p-5"
        onSubmit={(e) => {
          if (step < 2) {
            e.preventDefault();
            tryNext();
            return;
          }
          try {
            sessionStorage.removeItem(DRAFT_KEY);
          } catch {
            /* ignore */
          }
        }}
      >
        {/* Always present so multipart submit has all fields */}
        <input type="hidden" name="descriptionAr" value={form.descriptionAr} />
        <input type="hidden" name="modelNumber" value={form.modelNumber} />
        <input type="hidden" name="statedPriceUsd" value={form.statedPriceUsd} />
        <input type="hidden" name="statedPriceCurrency" value={form.statedPriceCurrency} />
        <input type="hidden" name="quantity" value={form.quantity} />
        <input type="hidden" name="cityAr" value={form.cityAr} />
        <input type="hidden" name="placeNameAr" value={form.placeNameAr} />
        <input type="hidden" name="sellerContact" value={form.sellerContact} />
        <input type="hidden" name="sourceUrl" value={form.sourceUrl} />
        <input type="hidden" name="budgetMinUsd" value={form.budgetMinUsd} />
        <input type="hidden" name="budgetMaxUsd" value={form.budgetMaxUsd} />
        <input type="hidden" name="traderNotes" value={form.traderNotes} />

        <div className={cn(step !== 0 && "hidden")}>
          <HelpField
            locale={locale}
            label={t.brokerageFieldDescription}
            help={
              locale === "en"
                ? "Describe the piece clearly: type, maker or source, approximate age, condition, and anything that helps us inspect and buy it."
                : "اكتب ما هي القطعة بوضوح: النوع، الصانع أو المصدر، العمر التقريبي، الحالة، وأي تفاصيل تساعدنا في المعاينة والشراء."
            }
          >
            <Textarea
              name="descriptionArVisible"
              required
              minLength={3}
              rows={4}
              value={form.descriptionAr}
              onChange={(e) => update("descriptionAr", e.target.value)}
              invalid={showMissing && form.descriptionAr.trim().length < 3}
            />
          </HelpField>
          {/* Keep mounted so file inputs survive later steps */}
          <div className="mt-4">
            <BrokeragePhotoField
              locale={locale}
              onMetaChange={(photosMeta) => {
                setPhotosNeedReattach(false);
                setDraft((d) => ({ ...d, photosMeta }));
              }}
            />
            {photosNeedReattach ? (
              <p className="mt-2 text-xs text-[color:var(--rad-warn,var(--ro-amber-800))]">
                {locale === "ar"
                  ? "كانت هناك صور في المسودة — أعد إرفاقها قبل الإرسال."
                  : "Draft had photos — please re-attach them before sending."}
              </p>
            ) : null}
          </div>
          <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
            <HelpField
            locale={locale}
              label={t.brokerageFieldCategory}
              optional
              help={
                locale === "en"
                  ? "The model number or code if there is one (the maker’s code or the seller’s item number). Leave it empty if you don’t have it."
                  : "رقم أو كود الموديل إن وُجد (مثلاً كود الصانع أو رقم القطعة عند البائع). اتركه فارغاً إن لم يكن لديك."
              }
            >
              <Input
                name="modelNumberVisible"
                value={form.modelNumber}
                onChange={(e) => update("modelNumber", e.target.value)}
              />
            </HelpField>
            <HelpField
            locale={locale}
              label={locale === "en" ? "Price the seller quoted you" : "السعر الذي أبلغك به البائع"}
              help={
                locale === "en"
                  ? "Choose the currency, then type the price the seller asked for. Secure payment happens before the inspection; we buy only if the score is above 60 and after you approve the report. A 2% quality-inspection fee is added to the invoice."
                  : "اختر العملة ثم اكتب السعر الذي طلبه البائع. الدفع الآمن يتم قبل المعاينة، ونشتري فقط إذا تجاوز السكور 60 وبعد موافقتك على التقرير. تُضاف عمولة فحص جودة 2% على الفاتورة."
              }
            >
              <div className="flex gap-2">
                <select
                  name="statedPriceCurrencyVisible"
                  className="h-11 w-[7.5rem] shrink-0 rounded-xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] px-2 text-sm text-[color:var(--rad-tx)]"
                  value={form.statedPriceCurrency}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      form: {
                        ...d.form,
                        statedPriceCurrency: e.target.value === "SYP" ? "SYP" : "USD",
                      },
                    }))
                  }
                  aria-label={locale === "en" ? "Price currency" : "عملة السعر"}
                >
                  <option value="USD">{locale === "en" ? "USD · Dollar" : "USD · دولار"}</option>
                  <option value="SYP">{locale === "en" ? "SYP · Lira" : "SYP · ليرة"}</option>
                </select>
                <Input
                  name="statedPriceUsdVisible"
                  type="number"
                  required
                  min={1}
                  dir="ltr"
                  className="min-w-0 flex-1"
                  value={form.statedPriceUsd}
                  onChange={(e) => update("statedPriceUsd", e.target.value)}
                  invalid={showMissing && !(Number(form.statedPriceUsd) > 0)}
                />
              </div>
            </HelpField>
            <HelpField locale={locale} label={t.brokerageFieldQuantity} help={locale === "en" ? "How many pieces you want — required." : "عدد القطع المطلوبة — حقل إلزامي."}>
              <Input
                name="quantityVisible"
                type="number"
                required
                min={1}
                max={99}
                dir="ltr"
                value={form.quantity}
                onChange={(e) => update("quantity", e.target.value)}
                invalid={
                  showMissing &&
                  !(Number.isInteger(Number(form.quantity)) && Number(form.quantity) >= 1)
                }
              />
            </HelpField>
          </div>
        </div>

        {step === 1 ? (
          <>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <Field label={locale === "en" ? "City where the piece is" : "المدينة التي توجد فيها القطعة"}>
                <Input
                  name="cityArVisible"
                  required
                  value={form.cityAr}
                  onChange={(e) => update("cityAr", e.target.value)}
                  invalid={showMissing && form.cityAr.trim().length < 2}
                />
              </Field>
              <Field label={t.brokerageFieldPlace}>
                <Input
                  name="placeNameArVisible"
                  value={form.placeNameAr}
                  onChange={(e) => update("placeNameAr", e.target.value)}
                />
              </Field>
            </div>
            <Field label={t.brokerageFieldSeller}>
              <Input
                name="sellerContactVisible"
                value={form.sellerContact}
                onChange={(e) => update("sellerContact", e.target.value)}
              />
            </Field>
            <Field label={t.brokerageFieldSource}>
              <Input
                name="sourceUrlVisible"
                dir="ltr"
                value={form.sourceUrl}
                onChange={(e) => update("sourceUrl", e.target.value)}
              />
            </Field>
            <Field label={t.brokerageFieldNotes}>
              <Textarea
                name="traderNotesVisible"
                rows={3}
                value={form.traderNotes}
                onChange={(e) => update("traderNotes", e.target.value)}
              />
            </Field>
          </>
        ) : null}

        {step === 2 ? (
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-ro-muted">{t.brokerageFieldDescription}</dt>
              <dd className="font-medium text-ro-ink">{form.descriptionAr || "—"}</dd>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-ro-muted">{t.brokerageFieldCity}</dt>
                <dd>{form.cityAr || "—"}</dd>
              </div>
              <div>
                <dt className="text-ro-muted">{t.brokerageFieldPlace}</dt>
                <dd>{form.placeNameAr || "—"}</dd>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <dt className="text-ro-muted">{locale === "en" ? "Price" : "السعر"}</dt>
                <dd dir="ltr">
                  {form.statedPriceUsd
                    ? `${form.statedPriceUsd} ${form.statedPriceCurrency}`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-ro-muted">{t.brokerageFieldQuantity}</dt>
                <dd dir="ltr">{form.quantity || "—"}</dd>
              </div>
              <div>
                <dt className="text-ro-muted">{locale === "en" ? "City of the piece" : "مدينة القطعة"}</dt>
                <dd>{form.cityAr || "—"}</dd>
              </div>
            </div>
            {draft.photosMeta.length > 0 ? (
              <div>
                <dt className="text-ro-muted">{t.brokeragePiecePhotos}</dt>
                <dd dir="ltr">{draft.photosMeta.map((p) => p.name).join(" · ")}</dd>
              </div>
            ) : null}
            {form.traderNotes ? (
              <div>
                <dt className="text-ro-muted">{t.brokerageFieldNotes}</dt>
                <dd>{form.traderNotes}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {showMissing && missing().length > 0 ? (
          <div
            role="alert"
            className="rounded-xl border p-3.5 text-sm"
            style={{ borderColor: "rgba(224,160,48,.6)", background: "rgba(224,160,48,.14)" }}
          >
            <p className="font-bold">{locale === "en" ? "Complete these fields to continue:" : "أكمل الحقول التالية للمتابعة:"}</p>
            <ul className="mt-1 list-inside list-disc space-y-0.5">
              {missing().map((m) => (
                <li key={m.key}>{m.text}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {state && !state.ok ? (
          <p className="text-sm text-[var(--ro-danger-700)]">{state.error}</p>
        ) : null}

        <div className="rad-above-tab sticky z-[5] -mx-1 mt-2 flex flex-wrap gap-2 border-t border-[color:var(--rad-bd)] bg-[color:var(--rad-c0)] px-1 pt-3 pb-2">
          {step > 0 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              {t.wizardBack}
            </Button>
          ) : null}
          {step < 2 ? (
            <Button type="button" onClick={tryNext} className="ms-auto w-full sm:w-auto" size="lg">
              {t.wizardNext}
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={pending || navigating || !!successId}
              className="ms-auto w-full sm:w-auto"
              size="lg"
            >
              {pending ? t.brokerageSubmitting : t.brokerageSubmit}
            </Button>
          )}
        </div>
      </form>

      {successId ? (
        <div
          role="status"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--ro-ink-950)_45%,transparent)] p-6"
        >
          <div className="rad-card max-w-sm space-y-3 p-6 text-center">
            <p className="text-2xl font-semibold text-ro-ink">
              {t.brokerageSuccessTitle}
            </p>
            <p className="text-sm text-ro-muted">{t.brokerageSuccessBody}</p>
            <Button
              type="button"
              onClick={() => {
                setNavigating(true);
                router.push(`/trader/brokerage/${successId}`);
              }}
            >
              {t.brokerageSuccessContinue}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
