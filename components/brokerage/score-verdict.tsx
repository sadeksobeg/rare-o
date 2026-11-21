import { BUY_SCORE, buysAtScore } from "@/lib/brokerage/inspection";

/** The buy decision, painted as a single verdict rather than a table footnote. */
export function ScoreVerdict({ score }: { score: number | null }) {
  if (score == null) return null;
  const buy = buysAtScore(score);
  return (
    <section
      className="relative overflow-hidden rounded-[22px] px-5 py-6 text-white sm:px-7"
      style={{
        background: buy
          ? "linear-gradient(135deg, #1c6b45 0%, #0e3d28 55%, #07140e 100%)"
          : "linear-gradient(135deg, #6b2430 0%, #3a1218 55%, #14080b 100%)",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -end-10 -top-16 size-48 rounded-full opacity-40"
        style={{ background: "radial-gradient(circle, rgba(255,255,255,.35), transparent 68%)" }}
      />
      <p className="text-[11px] font-medium tracking-normal text-white/75">نتيجة المعاينة</p>
      <div className="mt-2 flex items-end justify-between gap-4">
        <p className="text-3xl font-semibold leading-none sm:text-4xl">{buy ? "نشتري" : "لا نشتري"}</p>
        <p className="text-end">
          <span className="block text-4xl font-semibold tabular-nums leading-none" dir="ltr">
            <bdi>{score}</bdi>
          </span>
          <span className="mt-1 block text-[11px] text-white/70">من 100</span>
        </p>
      </div>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85">
        {buy
          ? `السكور أعلى من ${BUY_SCORE}، فنشتري القطعة لصالح التاجر.`
          : `السكور ${BUY_SCORE} أو أقل، فلا نشتري هذه القطعة.`}
      </p>
    </section>
  );
}
