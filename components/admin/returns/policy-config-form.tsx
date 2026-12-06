"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  restoreReturnPolicyBaselineAction,
  saveReturnPolicyConfigAction,
  saveReturnPolicyTiersAction,
} from "@/app/returns-actions";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { Field } from "@/components/ui-kit/field";
import { detectBaselineWarnings } from "@/lib/returns/baseline";
import type { ReturnPolicyCopy, ReturnTierView } from "@/lib/returns/types";
import { formErrorClass } from "@/lib/ui/form-classes";

export function ReturnPolicyConfigForm({
  locale,
  enabled,
  copy,
  tiers,
}: {
  locale: string;
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [tierRows, setTierRows] = useState(tiers);
  const [warnReason, setWarnReason] = useState("");

  return (
    <div className="space-y-10">
      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}
      {ok ? (
        <p className="text-sm text-[color:var(--rad-ok,#86efac)]" role="status">
          {ar ? "حُفظت السياسة." : "Policy saved."}
        </p>
      ) : null}

      <aside
        className="rounded-lg border border-[color:var(--rad-bd)] bg-[color:var(--rad-panel,transparent)] p-4 text-sm leading-relaxed text-[color:var(--rad-tx2)]"
        role="note"
      >
        {ar
          ? "تنبيه قانوني: مدد «تغيير الرأي» التجارية في الطبقات أدناه لا تمنع حقوق المستهلك القانونية في بلد المشتري. إن شحنتم لأوروبا أو بريطانيا فالقانون غالباً يفرض 14 يوماً من الاستلام مهما كان السعر — راجعوا النص مع مستشار قانوني قبل تفعيل enabled."
          : "Legal note: commercial change-of-mind tiers below do not override the buyer’s statutory consumer rights. If you ship to the EU or UK, the law usually requires 14 days from delivery regardless of price — have counsel review copy before flipping enabled."}
      </aside>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const draftCopy = {
            returnShippingAr: String(fd.get("returnShippingAr") || ""),
            returnShippingEn: String(fd.get("returnShippingEn") || ""),
            defectCoverAr: String(fd.get("defectCoverAr") || ""),
            defectCoverEn: String(fd.get("defectCoverEn") || ""),
          };
          const warnings = detectBaselineWarnings({
            tiers: [],
            copy: draftCopy as ReturnPolicyCopy,
            enabled: true,
          });
          if (warnings.length) {
            const msg = ar
              ? "تحذير: القيمة أدنى من الخط الأساسي v1.0 (مدة/رد الشحن الأصلي/غطاء التلف). أكّد بكتابة سبب في الحقل أدناه — التحذير لا يمنع الحفظ."
              : "Warning: value is below baseline v1.0 (window / original shipping refund / defect cover). Confirm with a written reason below — this does not block save.";
            if (!warnReason.trim() || warnReason.trim().length < 3) {
              setError(msg);
              return;
            }
            if (!window.confirm(msg)) return;
            fd.set("baselineWarnReason", warnReason.trim());
          }
          setError(null);
          setOk(false);
          start(async () => {
            const res = await saveReturnPolicyConfigAction(fd);
            if (!res.ok) setError(res.error);
            else {
              setOk(true);
              router.refresh();
            }
          });
        }}
      >
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => {
              if (
                !window.confirm(
                  ar
                    ? "استعادة الافتراضي v1.0؟ سيُستبدل النص والطبقات الحية بالخط الأساسي."
                    : "Restore baseline v1.0? Live copy and tiers will be replaced."
                )
              ) {
                return;
              }
              setError(null);
              setOk(false);
              start(async () => {
                const res = await restoreReturnPolicyBaselineAction();
                if (!res.ok) setError(res.error);
                else {
                  setOk(true);
                  router.refresh();
                }
              });
            }}
          >
            {ar ? "استعادة الافتراضي v1.0" : "Restore baseline v1.0"}
          </Button>
        </div>
        <TextField
          name="baselineWarnReason"
          label={ar ? "سبب تجاوز الخط الأساسي (إن وُجد تحذير)" : "Reason when below baseline (if warned)"}
          dense
          value={warnReason}
          onChange={(e) => setWarnReason(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="enabled" value="1" defaultChecked={enabled} />
          {ar ? "تفعيل سياسة الإرجاع في المتجر" : "Enable return policy on the storefront"}
        </label>

        {(
          [
            ["introAr", "مقدمة عربية", copy.introAr],
            ["introEn", "Intro EN", copy.introEn],
            ["defectCoverAr", "التالف عربي", copy.defectCoverAr],
            ["defectCoverEn", "Defect EN", copy.defectCoverEn],
            ["changeOfMindAr", "تغيير الرأي عربي", copy.changeOfMindAr],
            ["changeOfMindEn", "Change of mind EN", copy.changeOfMindEn],
            ["remedyAr", "العلاج عربي", copy.remedyAr],
            ["remedyEn", "Remedy EN", copy.remedyEn],
            ["conditionAr", "الحالة عربي", copy.conditionAr],
            ["conditionEn", "Condition EN", copy.conditionEn],
            ["packagingAr", "التغليف عربي", copy.packagingAr],
            ["packagingEn", "Packaging EN", copy.packagingEn],
            ["accessoriesAr", "الملحقات عربي", copy.accessoriesAr],
            ["accessoriesEn", "Accessories EN", copy.accessoriesEn],
            ["returnShippingAr", "شحن الإرجاع عربي", copy.returnShippingAr],
            ["returnShippingEn", "Return shipping EN", copy.returnShippingEn],
            ["responseSlaAr", "مهلة الرد عربي", copy.responseSlaAr],
            ["responseSlaEn", "Response SLA EN", copy.responseSlaEn],
            ["misuseAr", "سوء الاستخدام عربي", copy.misuseAr],
            ["misuseEn", "Misuse EN", copy.misuseEn],
            ["expertAr", "الخبراء عربي", copy.expertAr],
            ["expertEn", "Experts EN", copy.expertEn],
            ["forceMajeureAr", "القوة القاهرة عربي", copy.forceMajeureAr],
            ["forceMajeureEn", "Force majeure EN", copy.forceMajeureEn],
            ["noteAr", "ملاحظة عربية", copy.noteAr],
            ["noteEn", "Note EN", copy.noteEn],
          ] as const
        ).map(([name, label, value]) => (
          <Field key={name} label={label}>
            <textarea
              name={name}
              defaultValue={value}
              rows={3}
              className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            />
          </Field>
        ))}

        <Field label={ar ? "من يتحمل شحن الإرجاع" : "Return shipping payer"}>
          <select
            name="returnShippingPayer"
            defaultValue={copy.returnShippingPayer}
            className="rad-slc w-full"
          >
            <option value="customer">{ar ? "المشتري" : "Customer"}</option>
            <option value="merchant">{ar ? "المتجر" : "Merchant"}</option>
            <option value="shared">{ar ? "مشترك" : "Shared"}</option>
          </select>
        </Field>
        <TextField
          name="responseSlaDays"
          label={ar ? "مهلة الرد (أيام عمل)" : "Response SLA (business days)"}
          type="number"
          dense
          defaultValue={String(copy.responseSlaDays)}
        />

        <Button type="submit" disabled={pending}>
          {ar ? "حفظ النصوص" : "Save copy"}
        </Button>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">{ar ? "طبقات تغيير الرأي (USD مدفوع)" : "Change-of-mind tiers (paid USD)"}</h2>
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {ar
            ? "الاتجاه الحالي: المدة تطول مع ارتفاع السعر. windowDays = 0 يعني لا تغيير رأي (غطاء التالف يبقى). هذه المدد تجارية ولا تُلغي حقوق المستهلك القانونية في بلد الشحن."
            : "Current direction: longer window at higher price. windowDays = 0 = no change-of-mind (defect cover remains). These windows are commercial and do not cancel statutory consumer rights in the ship-to country."}
        </p>
        <div className="space-y-3">
          {tierRows.map((tier, idx) => (
            <div
              key={tier.id || idx}
              className="grid gap-2 rounded-lg border border-[color:var(--rad-bd)] p-3 sm:grid-cols-3"
            >
              <TextField
                name={`minUsd-${idx}`}
                label="minUsd"
                type="number"
                dense
                value={String(tier.minUsd)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTierRows((rows) => rows.map((r, i) => (i === idx ? { ...r, minUsd: v } : r)));
                }}
              />
              <TextField
                name={`maxUsd-${idx}`}
                label="maxUsd"
                type="number"
                dense
                value={tier.maxUsd == null ? "" : String(tier.maxUsd)}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  const v = raw === "" ? null : Number(raw);
                  setTierRows((rows) => rows.map((r, i) => (i === idx ? { ...r, maxUsd: v } : r)));
                }}
              />
              <TextField
                name={`windowDays-${idx}`}
                label="windowDays"
                type="number"
                dense
                value={String(tier.windowDays)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTierRows((rows) =>
                    rows.map((r, i) => (i === idx ? { ...r, windowDays: v } : r))
                  );
                }}
              />
              <TextField
                name={`labelAr-${idx}`}
                label={ar ? "تسمية عربية" : "Label AR"}
                dense
                value={tier.labelAr}
                onChange={(e) => {
                  const v = e.target.value;
                  setTierRows((rows) => rows.map((r, i) => (i === idx ? { ...r, labelAr: v } : r)));
                }}
              />
              <TextField
                name={`labelEn-${idx}`}
                label={ar ? "تسمية إنجليزية" : "Label EN"}
                dense
                value={tier.labelEn}
                onChange={(e) => {
                  const v = e.target.value;
                  setTierRows((rows) => rows.map((r, i) => (i === idx ? { ...r, labelEn: v } : r)));
                }}
              />
              <label className="flex items-center gap-2 text-sm self-end pb-2">
                <input
                  type="checkbox"
                  checked={tier.active}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setTierRows((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, active: v } : r))
                    );
                  }}
                />
                {ar ? "نشطة" : "Active"}
              </label>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              setTierRows((rows) => [
                ...rows,
                {
                  id: "",
                  minUsd: 0,
                  maxUsd: null,
                  windowDays: 0,
                  sortOrder: (rows.length + 1) * 10,
                  active: true,
                  labelAr: "",
                  labelEn: "",
                },
              ])
            }
          >
            {ar ? "إضافة طبقة" : "Add tier"}
          </Button>
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              const payload = tierRows.map((t, i) => ({
                ...(t.id ? { id: t.id } : {}),
                minUsd: t.minUsd,
                maxUsd: t.maxUsd,
                windowDays: t.windowDays,
                sortOrder: t.sortOrder || (i + 1) * 10,
                active: t.active,
                labelAr: t.labelAr,
                labelEn: t.labelEn,
              }));
              const warnings = detectBaselineWarnings({
                tiers: payload,
                copy: {
                  returnShippingAr: "أصلية",
                  returnShippingEn: "original",
                  defectCoverAr: "تالف 7",
                  defectCoverEn: "damaged 7",
                } as ReturnPolicyCopy,
                enabled: true,
              });
              if (warnings.some((w) => w.startsWith("COM_WINDOW_BELOW_14"))) {
                const msg = ar
                  ? "تحذير: مدة تغيير الرأي أقل من 14 يوماً للطبقات ≥100$. اكتب سبباً في الحقل أعلاه ثم أكّد. التحذير لا يمنع."
                  : "Warning: change-of-mind window below 14 days for ≥$100 tiers. Enter a reason above then confirm. Does not block.";
                if (!warnReason.trim() || warnReason.trim().length < 3) {
                  setError(msg);
                  return;
                }
                if (!window.confirm(msg)) return;
              }
              setError(null);
              setOk(false);
              start(async () => {
                const res = await saveReturnPolicyTiersAction(
                  JSON.stringify(payload),
                  warnReason.trim()
                );
                if (!res.ok) setError(res.error);
                else {
                  setOk(true);
                  router.refresh();
                }
              });
            }}
          >
            {ar ? "حفظ الطبقات" : "Save tiers"}
          </Button>
        </div>
      </section>
    </div>
  );
}
