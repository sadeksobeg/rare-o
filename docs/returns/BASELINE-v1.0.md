# RARE OUD — Return policy baseline v1.0

Source of truth for seed defaults. Admin may publish different live values; restoring v1.0 rewrites the live config/tiers to this baseline. Automated check: `npm run test:returns-baseline`.

## Arabic / العربية

- **التلف أو عدم المطابقة:** مقبول دائماً؛ إبلاغ خلال **7 أيام** من الاستلام؛ شحن الإرجاع علينا؛ ونرد كلفة الشحن الأصلية القياسية.
- **تغيير الرأي:** **14 يوماً** من تأكيد التسليم للقطع من **100$ فأكثر**؛ لا تغيير رأي تحت 100$ (غطاء التالف يبقى).
- **شحن إرجاع تغيير الرأي:** على المشتري (مؤمَّن).
- **الشروط:** حالة أصلية + تغليف + ملحقات؛ الفحص مسموح؛ الأوتار والريش المفتوحة مستثناة إلا التالف؛ المصنوع حسب الطلب والمنقوش مستثنى من تغيير الرأي.
- **المهل:** رد خلال **3** أيام عمل؛ فحص خلال **3** أيام عمل؛ استرداد خلال **14** يوماً (تشغيلي).
- **التحقق:** رقم الطلب + الهاتف المطابق؛ رسالة خطأ واحدة؛ حد **5** محاولات / **15** دقيقة؛ حتى **4** صور.
- **بداية النافذة:** من `deliveredAt` مع تعديل يدوي بسبب مكتوب.
- **الطبقات seed:** أقل من 100$ → 0 يوم؛ 100$ فأكثر → 14 يوماً.

## English

- **Defect / not-as-described:** always considered; report within **7 days** of delivery; we cover return shipping and refund standard original outbound shipping.
- **Change of mind:** **14 days** from confirmed delivery for pieces **$100+**; none under $100 (defect cover remains).
- **Change-of-mind return shipping:** buyer (insured).
- **Conditions:** original condition + packing + accessories; inspection allowed; opened strings/picks excluded unless defective; MTO/engraved excluded from change-of-mind.
- **SLAs:** respond in **3** business days; inspect in **3** business days; refund within **14** days (ops).
- **Verify:** order reference + matching phone; one opaque error; **5** attempts / **15** minutes; up to **4** photos.
- **Window start:** `deliveredAt`, with manual override + written reason.
- **Seed tiers:** under $100 → 0 days; $100+ → 14 days.
