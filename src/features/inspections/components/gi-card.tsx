import { getTranslations } from "next-intl/server";
import type { ReportGi } from "../report-types";
import { formatDate } from "@/features/crafts/format";

export async function GiCard({ gi }: { gi: ReportGi | null }) {
  const t = await getTranslations("Report.gi");

  if (!gi) {
    return (
      <div className="border border-ink/20 p-4 sm:p-5">
        <h2 className="font-serif text-2xl">{t("title")}</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink/65">{t("noCraft")}</p>
      </div>
    );
  }

  if (gi.state === "not_published") {
    return (
      <div className="border border-ink/20 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl">{t("title")}</h2>
          <p className="text-sm text-weld">{t("notPublished")}</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">{t("notPublishedBody")}</p>
        <p className="mt-4 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
          {t("legalLimit")}
        </p>
      </div>
    );
  }

  return (
    <div className="border border-ink/20 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-2xl">{t("title")}</h2>
        <p className="text-sm text-verdigris">{t("published")}</p>
      </div>
      <p className="mt-1 text-sm text-ink/65">{gi.craftName}</p>
      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-2xs font-semibold text-ink/70">{t("registrationNumber")}</dt>
          <dd className="mt-1 text-ink/80">{gi.giNumber ?? t("notRecorded")}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/70">{t("registrationYear")}</dt>
          <dd className="mt-1 tabular-nums text-ink/80">
            {gi.registrationYear ?? t("notRecorded")}
          </dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/70">{t("applicant")}</dt>
          <dd className="mt-1 text-ink/80">{gi.applicant ?? t("notRecorded")}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/70">{t("goodsClass")}</dt>
          <dd className="mt-1 text-ink/80">{gi.goodsClass ?? t("notRecorded")}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/70">{t("status")}</dt>
          <dd className="mt-1 text-ink/80">{gi.status ?? t("notRecorded")}</dd>
        </div>
      </dl>
      <p className="mt-4 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
        {t("checked", { date: formatDate(gi.verifiedAt) })}
      </p>
      <p className="mt-2 text-sm leading-relaxed">
        <a
          href={gi.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="underline decoration-ink/30 underline-offset-4 hover:text-vat"
        >
          {gi.sourceTitle ?? t("openSource")}
        </a>
      </p>
      <p className="mt-4 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
        {t("legalLimit")}
      </p>
    </div>
  );
}
