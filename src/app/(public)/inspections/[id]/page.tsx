import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import {
  canViewInspection,
  getInspectionAccessRow,
  getViewer,
  isInspectionOwner,
  shareUrlFor,
} from "@/features/inspections/access";
import { inspectionIdSchema, shareTokenSchema } from "@/features/inspections/schema";
import {
  getInspectionShareState,
  getReportOverview,
  getReviewForInspection,
} from "@/features/inspections/queries";
import { getReportLocaleCopy } from "@/features/inspections/report-copy";
import { formatDate } from "@/features/crafts/format";
import { ReportBand } from "@/features/inspections/components/report-band";
import { GiCard } from "@/features/inspections/components/gi-card";
import { ReportActions } from "@/features/inspections/components/report-actions";
import { ReviewCard } from "@/features/inspections/components/review-card";
import {
  IndicatorSection,
  LoupeSection,
  PhotoSection,
  ReferenceSection,
  ReportSectionSkeleton,
} from "@/features/inspections/components/report-sections";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ share?: string | string[] }>;
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspection report",
  description: "A comparison of visible features with verified craft references.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InspectionReportPage({ params, searchParams }: Props) {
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
  const curator = viewer.session?.user.role === "curator" || viewer.session?.user.role === "admin";
  const [report, shareState, review] = await Promise.all([
    getReportOverview(parsed.data),
    owner ? getInspectionShareState(parsed.data) : Promise.resolve({ enabled: false, token: null }),
    owner ? getReviewForInspection(parsed.data) : Promise.resolve(null),
  ]);

  if (!report) {
    notFound();
  }

  const { nextSteps, limits } = await getReportLocaleCopy(report.band);

  const imageShareToken = owner ? null : shareToken;
  const shareUrl =
    owner && shareState.enabled && shareState.token
      ? shareUrlFor(parsed.data, shareState.token)
      : null;
  const printHref = `/inspections/${parsed.data}/print${
    shareToken ? `?share=${encodeURIComponent(shareToken)}` : ""
  }`;

  return (
    <article className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label={t("breadcrumb")} className="flex flex-wrap gap-x-2 text-sm text-ink/65">
        <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
          Parakh
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href="/inspections"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          {t("inspectionsCrumb")}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{t("reportCrumb")}</span>
      </nav>

      {!owner && !curator ? (
        <p className="mt-5 border-l-2 border-vat bg-vat/5 px-4 py-3 text-sm leading-relaxed text-ink/70">
          {t("sharedView")}
        </p>
      ) : null}
      {curator && !owner ? (
        <p className="mt-5 border-l-2 border-vat bg-vat/5 px-4 py-3 text-sm leading-relaxed text-ink/70">
          {t("curatorView")}
        </p>
      ) : null}

      <header className="mt-7 border-b border-ink/15 pb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-vat">{t(`status.${report.status}`)}</p>
          <div className="flex flex-wrap items-center gap-4 text-sm text-ink/70">
            <p className="tabular-nums">
              {formatDate(report.createdAt)}
              {report.completedAt
                ? ` · ${t("finished", { date: formatDate(report.completedAt) })}`
                : ""}
            </p>
            <Link
              href={printHref}
              target="_blank"
              className="underline decoration-ink/25 underline-offset-4 hover:text-vat print:hidden"
            >
              {t("printLink")}
            </Link>
          </div>
        </div>
        <h1 className="mt-3 max-w-[20ch] font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
          {report.craft?.name ?? t("titleFallback")}
        </h1>
        <p className="mt-4 max-w-[64ch] text-lg leading-relaxed text-ink/70">{t("intro")}</p>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="space-y-0 lg:col-span-8">
          <ReportBand report={report} canAnalyse={owner} />

          <Suspense fallback={<ReportSectionSkeleton title={t("features")} />}>
            <IndicatorSection inspectionId={parsed.data} shareToken={imageShareToken} />
          </Suspense>

          <Suspense fallback={<ReportSectionSkeleton title={t("photos")} />}>
            <PhotoSection inspectionId={parsed.data} shareToken={imageShareToken} />
          </Suspense>

          <Suspense fallback={<ReportSectionSkeleton title={t("compare")} />}>
            <LoupeSection inspectionId={parsed.data} shareToken={imageShareToken} />
          </Suspense>

          <Suspense fallback={<ReportSectionSkeleton title={t("references")} />}>
            <ReferenceSection inspectionId={parsed.data} shareToken={imageShareToken} />
          </Suspense>

          {nextSteps.length > 0 ? (
            <section aria-labelledby="next-title" className="border-b border-ink/15 py-6">
              <h2 id="next-title" className="font-serif text-2xl">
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

          <section aria-labelledby="limits-title" className="border-b border-ink/15 py-6">
            <h2 id="limits-title" className="font-serif text-2xl">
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
            <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink/65">
              {t("limitsNote")}
            </p>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <GiCard gi={report.gi} />

          <details className="border border-ink/20 p-4 text-sm">
            <summary className="cursor-pointer font-semibold text-ink/80">{t("method")}</summary>
            <dl className="mt-4 space-y-3 text-ink/65">
              <div>
                <dt className="text-2xs font-semibold text-ink/70">{t("threshold")}</dt>
                <dd className="mt-1 tabular-nums">{report.scoringConfigVersion}</dd>
              </div>
              <div>
                <dt className="text-2xs font-semibold text-ink/70">{t("embedding")}</dt>
                <dd className="mt-1 break-words">{report.embeddingModel}</dd>
              </div>
              <div>
                <dt className="text-2xs font-semibold text-ink/70">{t("observation")}</dt>
                <dd className="mt-1 break-words">{report.visionModel ?? t("notRun")}</dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-ink/15 pt-3 text-2xs leading-relaxed text-ink/70">
              {t("methodNote")}
            </p>
          </details>

          {owner ? (
            <>
              <ReportActions
                inspectionId={parsed.data}
                shareState={shareState}
                shareUrl={shareUrl}
              />
              <ReviewCard
                inspectionId={parsed.data}
                review={review}
                canRequest={Boolean(viewer.session) && report.status === "complete"}
                signedIn={Boolean(viewer.session)}
              />
            </>
          ) : curator ? (
            <div className="border border-ink/20 p-4 text-sm leading-relaxed text-ink/65">
              <h2 className="font-serif text-xl">{t("curatorCopy")}</h2>
              <p className="mt-2">{t("curatorBody")}</p>
            </div>
          ) : (
            <div className="border border-ink/20 p-4 text-sm leading-relaxed text-ink/65">
              <h2 className="font-serif text-xl">{t("readOnly")}</h2>
              <p className="mt-2">{t("readOnlyBody")}</p>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
