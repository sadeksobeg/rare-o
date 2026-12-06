import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function HandoffExplainer({
  dict,
  compact = false,
  className,
}: {
  dict: Dictionary;
  compact?: boolean;
  className?: string;
}) {
  const steps = [
    dict.home.handoffStep1,
    dict.home.handoffStep2,
    dict.home.handoffStep3,
  ];

  if (compact) {
    return (
      <section
        aria-label={dict.home.handoffTitle}
        className={cn(
          "rounded-[1rem] border border-ro-border bg-ro-surface/80 p-4 md:p-5",
          className
        )}
      >
        <h2 className="text-sm font-semibold text-ro-ink">{dict.home.handoffTitle}</h2>
        <ol className="mt-3 space-y-2.5">
          {steps.map((step, i) => (
            <li key={step} className="flex items-start gap-3">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full border border-ro-border text-xs font-semibold text-ro-plum"
              >
                {i + 1}
              </span>
              <span className="pt-0.5 text-sm leading-snug text-ro-text-2">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs leading-relaxed text-ro-muted">
          {dict.request.handoffHint}
        </p>
      </section>
    );
  }

  return (
    <section
      data-story="handoff"
      className={cn("relative overflow-hidden px-5 py-16 md:py-24", className)}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 50% 60% at 10% 0%, color-mix(in srgb, var(--ro-plum-300) 14%, transparent), transparent 60%)",
        }}
      />
      <div className="relative z-[1] mx-auto max-w-[1100px]">
        <div
          data-story-handoff-head
          className="mx-auto max-w-2xl text-center will-change-transform"
        >
          <p className="ro-type-overline text-ro-plum">{dict.home.discoveryEyebrow}</p>
          <h2 className="mt-3 font-display text-3xl tracking-wide md:text-5xl">
            {dict.home.handoffTitle}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ro-text-2 md:text-base">
            {dict.request.handoffHint}
          </p>
        </div>

        <ol className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
          {steps.map((step, i) => (
            <li
              key={step}
              data-story-handoff-step
              className="relative overflow-hidden rounded-[1.25rem] border border-ro-border bg-[#0B080D] px-5 py-8 text-[var(--ro-sand-100)] will-change-transform"
            >
              <span className="font-display text-4xl text-[var(--ro-plum-300)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="mt-5 text-base leading-relaxed md:text-lg">{step}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
