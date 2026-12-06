import { RotateCcw } from "lucide-react";

export function RefundNotice({ due, refunded, note }: { due: boolean; refunded: boolean; note: string }) {
  if (!due) return null;
  return (
    <p role="status" className="rad-card flex items-start gap-3 p-4 text-sm text-[color:var(--rad-tx)]">
      <RotateCcw className="mt-0.5 size-4 shrink-0 text-[color:var(--rad-ac)]" aria-hidden />
      <span>
        {refunded
          ? `أعدنا المبلغ الذي دفعته${note ? `: ${note}` : "."}`
          : "دفعتك مسجّلة لدينا وستُعاد إليك. يتواصل الفريق معك لترتيب ذلك."}
      </span>
    </p>
  );
}
