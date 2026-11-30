import type { ReportReference } from "../report-types";
import { getTranslations } from "next-intl/server";
import { referenceImageUrl } from "../image-urls";

export async function ReferenceList({ references }: { references: ReportReference[] }) {
  const t = await getTranslations("Report");

  if (references.length === 0) {
    return (
      <p className="border-y border-ink/15 py-5 text-sm leading-relaxed text-ink/65">
        {t("noReferences")}
      </p>
    );
  }

  return (
    <ol className="grid gap-5 sm:grid-cols-3">
      {references.map((reference, index) => (
        <li key={reference.referenceImageId} className="border border-ink/20">
          <div className="aspect-[4/3] bg-ink/5">
            {/* A plain img keeps the private image request's cookie and share token intact. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={referenceImageUrl(reference.referenceImageId)}
              alt={t("referenceView", {
                craft: reference.specimenTitle,
                angle: t(`angles.${reference.angle}`),
              })}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="space-y-2 p-3">
            <p className="text-2xs font-semibold tabular-nums text-vat">
              {t("nearest", {
                index: index + 1,
                similarity: reference.similarity.toFixed(3),
              })}
            </p>
            <p className="font-serif text-lg leading-tight">{reference.specimenTitle}</p>
            <p className="text-2xs leading-relaxed text-ink/65">
              {t("referenceView", {
                craft: reference.craftName,
                angle: t(`angles.${reference.angle}`),
              })}
            </p>
            <p className="text-2xs leading-relaxed text-ink/70">
              {reference.creditLine}. {reference.licence}.
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
