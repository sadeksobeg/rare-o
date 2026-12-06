"use client";

import { useMemo, useState } from "react";
import { DestinationCombobox } from "@/components/storefront/shipping/destination-combobox";
import { DestinationMark } from "@/components/storefront/shipping/flag";
import type { DestinationOption } from "@/lib/shipping/destination-options";
import { SYRIA_GOVERNORATE_OPTIONS } from "@/lib/shipping/syria-governorates";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const STATIC_SYRIA: DestinationOption[] = SYRIA_GOVERNORATE_OPTIONS.map((g) => ({
  code: g.code,
  nameAr: g.nameAr,
  nameEn: g.nameEn,
  flag: "SY",
  kind: "syria" as const,
}));

/** Minimal intl fallback when the priced-destinations API returns none yet. */
const STATIC_INTL: DestinationOption[] = [
  { code: "AE", nameAr: "الإمارات", nameEn: "United Arab Emirates", flag: "AE", kind: "intl" },
  { code: "SA", nameAr: "السعودية", nameEn: "Saudi Arabia", flag: "SA", kind: "intl" },
  { code: "KW", nameAr: "الكويت", nameEn: "Kuwait", flag: "KW", kind: "intl" },
  { code: "QA", nameAr: "قطر", nameEn: "Qatar", flag: "QA", kind: "intl" },
  { code: "BH", nameAr: "البحرين", nameEn: "Bahrain", flag: "BH", kind: "intl" },
  { code: "OM", nameAr: "عُمان", nameEn: "Oman", flag: "OM", kind: "intl" },
  { code: "JO", nameAr: "الأردن", nameEn: "Jordan", flag: "JO", kind: "intl" },
  { code: "LB", nameAr: "لبنان", nameEn: "Lebanon", flag: "LB", kind: "intl" },
  { code: "IQ", nameAr: "العراق", nameEn: "Iraq", flag: "IQ", kind: "intl" },
  { code: "EG", nameAr: "مصر", nameEn: "Egypt", flag: "EG", kind: "intl" },
  { code: "TR", nameAr: "تركيا", nameEn: "Turkey", flag: "TR", kind: "intl" },
  { code: "DE", nameAr: "ألمانيا", nameEn: "Germany", flag: "DE", kind: "intl" },
  { code: "FR", nameAr: "فرنسا", nameEn: "France", flag: "FR", kind: "intl" },
  { code: "GB", nameAr: "المملكة المتحدة", nameEn: "United Kingdom", flag: "GB", kind: "intl" },
  { code: "US", nameAr: "الولايات المتحدة", nameEn: "United States", flag: "US", kind: "intl" },
];

const t = (locale: Locale, ar: string, en: string) =>
  locale === "ar" ? ar : en;

/** Sentinel while Syria is chosen but no governorate yet. */
export const SYRIA_REGION_CODE = "__syria__";

/**
 * Country first (Syria pinned), then governorates when Syria is selected.
 */
export function DestinationFlow({
  locale,
  options,
  destinationCode,
  onChange,
  dense = false,
}: {
  locale: Locale;
  options: DestinationOption[];
  destinationCode: string;
  onChange: (code: string, option: DestinationOption | null) => void;
  dense?: boolean;
}) {
  const syriaGov = useMemo(() => {
    const fromApi = options.filter((d) => d.kind === "syria");
    return fromApi.length > 0 ? fromApi : STATIC_SYRIA;
  }, [options]);

  const intl = useMemo(() => {
    const fromApi = options.filter((d) => d.kind === "intl");
    return fromApi.length > 0 ? fromApi : STATIC_INTL;
  }, [options]);

  const selected =
    options.find((d) => d.code === destinationCode) ??
    syriaGov.find((d) => d.code === destinationCode) ??
    intl.find((d) => d.code === destinationCode) ??
    null;
  const syriaPending = destinationCode === SYRIA_REGION_CODE;
  const syriaMode = syriaPending || selected?.kind === "syria";
  const hasSyria = syriaGov.length > 0;

  const [mode, setMode] = useState<"syria" | "intl" | null>(() => {
    if (selected?.kind === "intl") return "intl";
    if (syriaMode) return "syria";
    return null;
  });
  const [openSignal, setOpenSignal] = useState(0);

  const activeMode = syriaMode ? "syria" : mode === "intl" || selected?.kind === "intl" ? "intl" : mode;
  const showIntl = activeMode === "intl";
  const countryValue = selected?.kind === "intl" ? selected.code : "";

  function pickIntl() {
    setMode("intl");
    if (syriaMode || destinationCode === SYRIA_REGION_CODE) {
      onChange("", null);
    }
    // Defer so this click does not immediately dismiss the panel via document mousedown.
    window.setTimeout(() => setOpenSignal((n) => n + 1), 0);
  }

  function pickSyria() {
    setMode("syria");
    onChange(SYRIA_REGION_CODE, null);
  }

  return (
    <div className="space-y-3">
      <div className="block space-y-1.5 text-sm">
        <span className="font-medium text-ro-ink">
          {t(locale, "الدولة", "Country")}
        </span>

        {hasSyria ? (
          <div
            role="group"
            aria-label={t(locale, "نوع الوجهة", "Destination type")}
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              data-testid="ro-shipping-pick-syria"
              aria-pressed={activeMode === "syria"}
              onClick={pickSyria}
              className={cn(
                "flex h-12 items-center justify-center gap-2 rounded-[var(--ro-r-sm)] border px-3 text-sm font-medium transition-colors",
                activeMode === "syria"
                  ? "border-[var(--ro-plum-900)] bg-[color-mix(in_srgb,var(--ro-plum-900)_12%,transparent)] text-ro-ink"
                  : "border-[var(--ro-border-control)] bg-ro-paper text-ro-muted hover:border-[var(--ro-plum-900)] hover:text-ro-ink"
              )}
            >
              <DestinationMark code="SY" kind="intl" />
              {t(locale, "سوريا", "Syria")}
            </button>
            <button
              type="button"
              data-testid="ro-shipping-pick-intl"
              aria-pressed={showIntl}
              onClick={pickIntl}
              className={cn(
                "flex h-12 items-center justify-center gap-2 rounded-[var(--ro-r-sm)] border px-3 text-sm font-medium transition-colors",
                showIntl
                  ? "border-[var(--ro-plum-900)] bg-[color-mix(in_srgb,var(--ro-plum-900)_12%,transparent)] text-ro-ink"
                  : "border-[var(--ro-border-control)] bg-ro-paper text-ro-muted hover:border-[var(--ro-plum-900)] hover:text-ro-ink"
              )}
            >
              {t(locale, "دولة أخرى", "Another country")}
            </button>
          </div>
        ) : null}

        {showIntl || !hasSyria ? (
          <DestinationCombobox
            locale={locale}
            value={countryValue}
            options={intl}
            excludeSyriaGovernorates
            dense={dense}
            name="destinationCountryCodeUi"
            openSignal={openSignal}
            placeholderAr="ابحث عن الدولة…"
            placeholderEn="Search country…"
            onChange={(code, opt) => {
              setMode("intl");
              onChange(code, opt);
            }}
          />
        ) : null}
      </div>

      {activeMode === "syria" && hasSyria ? (
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium text-ro-ink">
            {t(locale, "المحافظة", "Governorate")}
          </span>
          <select
            data-testid="ro-shipping-governorate"
            required
            value={selected?.kind === "syria" ? selected.code : ""}
            onChange={(e) => {
              const code = e.target.value;
              const opt = syriaGov.find((g) => g.code === code) ?? null;
              onChange(code || SYRIA_REGION_CODE, opt);
            }}
            className={cn(
              "h-12 w-full rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-ro-paper px-3 text-ro-ink outline-none transition-colors focus-visible:border-[var(--ro-plum-900)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]",
              dense && "h-10 text-sm"
            )}
          >
            <option value="">
              {t(locale, "اختر المحافظة…", "Choose a governorate…")}
            </option>
            {syriaGov.map((g) => (
              <option key={g.code} value={g.code}>
                {t(locale, g.nameAr, g.nameEn)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
