"use client";

import { useTranslations } from "next-intl";
import type { ReportIndicator } from "../report-types";
import { VERDICT_TONE } from "../report-language";

export function IndicatorList({ indicators }: { indicators: ReportIndicator[] }) {
  const t = useTranslations("Report");

  if (indicators.length === 0) {
    return (
      <p className="border-y border-ink/15 py-5 text-sm leading-relaxed text-ink/65">
        {t("noFeatures")}
      </p>
    );
  }

  return (
    <ol className="divide-y divide-ink/15 border-y border-ink/15">
      {indicators.map((indicator) => (
        <li key={indicator.featureId} className="py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h3 className="font-serif text-xl">{indicator.featureName}</h3>
            <span
              className={`border-l-2 pl-2 text-sm font-semibold ${VERDICT_TONE[indicator.verdict]}`}
            >
              {t(`verdicts.${indicator.verdict}`)}
            </span>
          </div>
          <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-ink/70">
            {indicator.featureDescription}
          </p>
          <p className="mt-3 max-w-[64ch] text-base leading-relaxed text-ink/80">
            {indicator.observation}
          </p>
          <p className="mt-2 text-2xs text-ink/70">
            {t(`confidenceShort.${indicator.confidence}`)}
            {indicator.verdict === "not_assessable" ? ` · ${t("addPhoto")}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}
