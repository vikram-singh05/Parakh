import { getReportImages, getReportIndicators, getReportReferences } from "../queries";
import type { ReportReference } from "../report-types";
import { getTranslations } from "next-intl/server";
import { inspectionImageUrl } from "../image-urls";
import { IndicatorList } from "./indicator-list";
import { LoupeCompare } from "./loupe-compare";
import { ReferenceList } from "./reference-list";

export function ReportSectionSkeleton({ title }: { title: string }) {
  return (
    <section aria-busy="true" className="border-y border-ink/15 py-6">
      <h2 className="font-serif text-2xl">{title}</h2>
      <div className="mt-4 space-y-3" aria-hidden="true">
        <div className="h-4 w-3/4 bg-ink/10" />
        <div className="h-4 w-1/2 bg-ink/10" />
      </div>
      <p className="sr-only">Loading {title.toLowerCase()}.</p>
    </section>
  );
}

export async function IndicatorSection({
  inspectionId,
  shareToken,
}: {
  inspectionId: string;
  shareToken: string | null;
}) {
  const t = await getTranslations("Report");
  const indicators = await getReportIndicators(inspectionId, shareToken);

  return (
    <section aria-labelledby="features-title" className="border-y border-ink/15 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="features-title" className="font-serif text-2xl">
          {t("features")}
        </h2>
        <p className="text-sm tabular-nums text-ink/70">
          {t("recorded", { count: indicators.length })}
        </p>
      </div>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/65">{t("featuresIntro")}</p>
      <div className="mt-5">
        <IndicatorList indicators={indicators} />
      </div>
    </section>
  );
}

export async function PhotoSection({
  inspectionId,
  shareToken,
}: {
  inspectionId: string;
  shareToken: string | null;
}) {
  const t = await getTranslations("Report");
  const images = await getReportImages(inspectionId, shareToken);

  if (images.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="photos-title" className="border-y border-ink/15 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="photos-title" className="font-serif text-2xl">
          {t("photos")}
        </h2>
        <p className="text-sm tabular-nums text-ink/70">{t("stored", { count: images.length })}</p>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image) => (
          <li key={image.id} className="border border-ink/15">
            <div className="aspect-[4/3] bg-ink/5">
              {/* A plain img keeps the private image request's cookie and share token intact. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={inspectionImageUrl(inspectionId, image.id, shareToken)}
                alt={t("photoAlt", { angle: t(`angles.${image.angle}`) })}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <p className="p-2 text-2xs font-semibold text-ink/65">{t(`angles.${image.angle}`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function ReferenceSection({
  inspectionId,
  shareToken,
}: {
  inspectionId: string;
  shareToken: string | null;
}) {
  const t = await getTranslations("Report");
  const references = await getReportReferences(inspectionId, shareToken);

  return (
    <section aria-labelledby="references-title" className="border-y border-ink/15 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="references-title" className="font-serif text-2xl">
          {t("references")}
        </h2>
        <p className="text-sm text-ink/70">{t("referencesMeta")}</p>
      </div>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/65">
        {t("referencesIntro")}
      </p>
      <div className="mt-5">
        <ReferenceList references={references} />
      </div>
    </section>
  );
}

export async function LoupeSection({
  inspectionId,
  shareToken,
}: {
  inspectionId: string;
  shareToken: string | null;
}) {
  const t = await getTranslations("Report");
  const [images, references] = await Promise.all([
    getReportImages(inspectionId, shareToken),
    getReportReferences(inspectionId, shareToken),
  ]);
  const image = images.find((item) => item.angle === "overall") ?? images[0];
  const reference: ReportReference | undefined = references[0];

  if (!image) {
    return null;
  }

  if (!reference) {
    return (
      <section aria-labelledby="loupe-title" className="border-y border-ink/15 py-6">
        <h2 id="loupe-title" className="font-serif text-2xl">
          {t("compare")}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink/65">{t("noReference")}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="loupe-title" className="border-y border-ink/15 py-6">
      <h2 id="loupe-title" className="sr-only">
        {t("compare")}
      </h2>
      <LoupeCompare
        inspectionId={inspectionId}
        imageId={image.id}
        imageAngle={image.angle}
        imageAlt={t("photoAlt", { angle: t(`angles.${image.angle}`) })}
        reference={reference}
        shareToken={shareToken}
      />
    </section>
  );
}
