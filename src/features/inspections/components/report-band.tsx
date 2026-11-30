import { getTranslations } from "next-intl/server";
import type { InspectionReport } from "../report-types";
import { BAND_COPY } from "../report-language";
import { AnalysisTrigger } from "./analysis-trigger";

const toneBorder: Record<string, string> = {
  verdigris: "border-verdigris",
  weld: "border-weld",
  madder: "border-madder",
  ink: "border-ink/30",
};

const toneText: Record<string, string> = {
  verdigris: "text-verdigris",
  weld: "text-weld",
  madder: "text-madder",
  ink: "text-ink/70",
};

export async function ReportBand({
  report,
  canAnalyse,
}: {
  report: InspectionReport;
  canAnalyse: boolean;
}) {
  const t = await getTranslations("Report");
  const copy = report.band ? BAND_COPY[report.band] : null;

  return (
    <section aria-labelledby="band-title" className="border-y border-ink/20 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="band-title" className="font-serif text-2xl">
          {t("reading")}
        </h2>
        <p className="text-sm text-ink/70">{t(`status.${report.status}`)}</p>
      </div>

      {report.status === "complete" && copy && report.band ? (
        <>
          <div className={`mt-4 border-l-4 pl-4 ${toneBorder[copy.tone]}`}>
            <p className={`font-serif text-2xl leading-tight ${toneText[copy.tone]}`}>
              {t(`bands.${report.band}.label`)}
            </p>
            <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/70">
              {t(`bands.${report.band}.description`)}
            </p>
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-2xs font-semibold text-ink/70">{t("confidenceLabel")}</dt>
              <dd className="mt-1 text-sm text-ink/80">
                <p>{report.confidence ? t(`confidence.${report.confidence}`) : t("notRecorded")}</p>
                {report.confidence ? (
                  <p className="mt-1 text-sm leading-relaxed text-ink/65">
                    {t(`confidenceReasons.${report.confidence}`)}
                  </p>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-2xs font-semibold text-ink/70">{t("whyBand")}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-ink/80">
                {t(`bandReasons.${report.band}`)}
              </dd>
            </div>
          </dl>
          {report.craft ? (
            <p className="mt-5 text-sm leading-relaxed text-ink/65">
              {t("comparedWith", { craft: report.craft.name })}
            </p>
          ) : (
            <p className="mt-5 text-sm leading-relaxed text-ink/65">{t("noCraft")}</p>
          )}
        </>
      ) : (
        <div className="mt-3">
          <p className="max-w-[62ch] text-sm leading-relaxed text-ink/70">
            {report.status === "failed"
              ? canAnalyse
                ? t("failedOwner")
                : t("failedVisitor")
              : t("preparing")}
          </p>
          {canAnalyse ? <AnalysisTrigger inspectionId={report.id} status={report.status} /> : null}
        </div>
      )}
    </section>
  );
}
