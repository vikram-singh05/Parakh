import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  canViewInspection,
  getInspectionAccessRow,
  getViewer,
  isInspectionOwner,
} from "@/features/inspections/access";
import { inspectionIdSchema, shareTokenSchema } from "@/features/inspections/schema";
import { getReportOverview } from "@/features/inspections/queries";
import { getReportLocaleCopy } from "@/features/inspections/report-copy";
import { ReportBand } from "@/features/inspections/components/report-band";
import { GiCard } from "@/features/inspections/components/gi-card";
import { PrintReportButton } from "@/features/inspections/components/print-report-button";
import {
  IndicatorSection,
  PhotoSection,
  ReferenceSection,
} from "@/features/inspections/components/report-sections";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ share?: string | string[] }>;
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspection report · print",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PrintReportPage({ params, searchParams }: Props) {
  const t = await getTranslations("Report");
  const { id } = await params;
  const parsed = inspectionIdSchema.safeParse(id);
  if (!parsed.success) {
    notFound();
  }

  const query = await searchParams;
  const shareToken =
    typeof query.share === "string" && shareTokenSchema.safeParse(query.share).success
      ? query.share
      : null;
  const [access, viewer] = await Promise.all([getInspectionAccessRow(parsed.data), getViewer()]);

  if (!access || !canViewInspection(access, viewer, shareToken)) {
    notFound();
  }

  const owner = isInspectionOwner(access, viewer);
  const report = await getReportOverview(parsed.data);
  if (!report) {
    notFound();
  }

  const { nextSteps, limits } = await getReportLocaleCopy(report.band);
  const imageShareToken = owner ? null : shareToken;

  return (
    <article className="mx-auto max-w-4xl px-5 py-8 sm:px-8 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/inspections/${parsed.data}${shareToken ? `?share=${encodeURIComponent(shareToken)}` : ""}`}
          className="text-sm underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          {t("backToReport")}
        </Link>
        <PrintReportButton />
      </div>

      <header className="mt-7 border-b border-ink/15 pb-6">
        <p className="text-sm font-semibold text-vat">Parakh · {t("printTitle")}</p>
        <h1 className="mt-3 max-w-[20ch] font-serif text-4xl leading-[1.05] tracking-tight">
          {report.craft?.name ?? t("titleFallback")}
        </h1>
        <p className="mt-4 max-w-[64ch] text-lg leading-relaxed text-ink/70">{t("intro")}</p>
        <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink/65">{t("printHint")}</p>
      </header>

      <ReportBand report={report} canAnalyse={false} />

      <IndicatorSection inspectionId={parsed.data} shareToken={imageShareToken} />

      <PhotoSection inspectionId={parsed.data} shareToken={imageShareToken} />

      <ReferenceSection inspectionId={parsed.data} shareToken={imageShareToken} />

      {nextSteps.length > 0 ? (
        <section aria-labelledby="print-next-title" className="border-b border-ink/15 py-6">
          <h2 id="print-next-title" className="font-serif text-2xl">
            {t("nextSteps")}
          </h2>
          <ol className="mt-4 space-y-3">
            {nextSteps.map((step) => (
              <li
                key={step}
                className="border-l border-vat pl-3 text-sm leading-relaxed text-ink/75"
              >
                {step}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="print-limits-title" className="border-b border-ink/15 py-6">
        <h2 id="print-limits-title" className="font-serif text-2xl">
          {t("limits")}
        </h2>
        <ul className="mt-4 space-y-3">
          {limits.map((limit) => (
            <li
              key={limit}
              className="border-l border-weld pl-3 text-sm leading-relaxed text-ink/70"
            >
              {limit}
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink/65">{t("limitsNote")}</p>
      </section>

      <div className="py-6">
        <GiCard gi={report.gi} />
      </div>

      <footer className="border-t border-ink/15 pt-4 text-2xs leading-relaxed text-ink/65">
        <p>{t("printFooter")}</p>
        <p className="mt-1 tabular-nums">
          {t("threshold")}: {report.scoringConfigVersion} · {t("embedding")}:{" "}
          {report.embeddingModel}
        </p>
      </footer>
    </article>
  );
}
