"use client";

import { useActionState } from "react";
import { addPrizeAction, saveDropAction, type LabResult } from "@/app/admin/(protected)/lab/coupons/actions";
import { DROP_RARITIES, LABELS } from "@/lib/coupons/constants";
import { controlClass } from "@/lib/ui/form-classes";
import { cn } from "@/lib/utils";

const init: LabResult = { ok: false };

function Msg({ r }: { r: LabResult }) {
  if (!r.message) return null;
  return <p role="status" className={cn("cl-msg", !r.ok && "is-err")}>{r.message}</p>;
}

export function DropForm() {
  const [r, act, pending] = useActionState(saveDropAction, init);
  return (
    <form action={act} className="grid gap-3 sm:grid-cols-2">
      <label className="cl-field">
        <span>المعرّف (لاتيني)</span>
        <input name="slug" dir="ltr" required className={controlClass} placeholder="eid-2027" />
      </label>
      <label className="cl-field">
        <span>العنوان</span>
        <input name="titleAr" required className={controlClass} />
      </label>
      <label className="cl-field">
        <span>Title (EN)</span>
        <input name="titleEn" dir="ltr" className={controlClass} />
      </label>
      <label className="cl-field">
        <span>الحكاية</span>
        <input name="storyAr" className={controlClass} />
      </label>
      <label className="cl-field">
        <span>يبدأ (دمشق)</span>
        <input type="datetime-local" name="startsAt" dir="ltr" required className={controlClass} />
      </label>
      <label className="cl-field">
        <span>ينتهي (دمشق)</span>
        <input type="datetime-local" name="endsAt" dir="ltr" required className={controlClass} />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="rad-btn rad-pri" disabled={pending}>أضف الدروب</button>
        <Msg r={r} />
      </div>
    </form>
  );
}

export function PrizeForm({ dropId, campaigns }: { dropId: string; campaigns: Array<{ id: string; name: string }> }) {
  const [r, act, pending] = useActionState(addPrizeAction, init);
  return (
    <form action={act} className="grid gap-2 sm:grid-cols-6">
      <input type="hidden" name="dropId" value={dropId} />
      <select name="campaignId" required className={cn(controlClass, "sm:col-span-2")} aria-label="الكوبون">
        <option value="">— الكوبون —</option>
        {campaigns.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <select name="rarity" className={controlClass} aria-label="الندرة">
        {DROP_RARITIES.map((x) => (
          <option key={x} value={x}>{LABELS.rarity[x].ar}</option>
        ))}
      </select>
      <input name="labelAr" required placeholder="اسم الجائزة" className={controlClass} />
      <input name="weight" inputMode="numeric" dir="ltr" placeholder="الوزن" className={controlClass} />
      <input name="stock" inputMode="numeric" dir="ltr" placeholder="الكمية" className={controlClass} />
      <div className="flex items-center gap-3 sm:col-span-6">
        <button className="rad-btn rad-sm rad-gh" disabled={pending}>أضف جائزة</button>
        <Msg r={r} />
      </div>
    </form>
  );
}
