import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { formatDate, formatPlace } from "@/features/crafts/format";
import { SpecimenCard } from "@/features/crafts/components/specimen-card";
import { getCraftPage, listPublicCrafts } from "@/features/crafts/queries";

type Props = { params: Promise<{ slug: string }> };

// New crafts and newly verified specimens can appear without a rebuild. The
// JSON data is still used as the fallback when a build has no database.
export const revalidate = 60;

export async function generateStaticParams() {
  const crafts = await listPublicCrafts();
  return crafts.map((craft) => ({ slug: craft.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCraftPage(slug);

  if (!page) {
    return { title: "Craft not found" };
  }

  return {
    title: page.craft.name,
    description: page.craft.summary,
    openGraph: {
      type: "article",
      title: page.craft.name,
      description: page.craft.summary,
    },
  };
}

export default async function CraftPage({ params }: Props) {
  const t = await getTranslations("CraftDetail");
  const { slug } = await params;
  const page = await getCraftPage(slug);

  if (!page) {
    notFound();
  }

  const { craft, specimens } = page;
  const gi = craft.giRecord;
  const giPublished = Boolean(
    gi?.isPublished && gi.verificationStatus === "verified" && gi.sourceUrl && gi.verifiedAt,
  );

  return (
    <article className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label={t("breadcrumb")} className="flex flex-wrap gap-x-2 text-sm text-ink/65">
        <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
          Parakh
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href="/crafts"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          {t("crafts")}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{craft.name}</span>
      </nav>

      <header className="mt-7 grid gap-8 border-b border-ink/15 pb-9 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="text-sm font-semibold text-vat">{craft.category}</p>
          <h1 className="mt-3 max-w-[18ch] font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
            {craft.name}
          </h1>
          <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-ink/75">{craft.summary}</p>
        </div>
        <dl className="grid content-start gap-4 text-sm lg:col-span-4 lg:border-l lg:border-ink/15 lg:pl-6">
          <div>
            <dt className="text-2xs font-semibold text-ink/65">{t("place")}</dt>
            <dd className="mt-1 text-ink/80">{formatPlace(craft.state, craft.district)}</dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold text-ink/65">{t("craftText")}</dt>
            <dd className="mt-1 text-weld">
              {craft.verificationStatus === "verified" ? t("reviewed") : t("workingNotes")}
            </dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold text-ink/65">{t("verifiedPieces")}</dt>
            <dd className="mt-1 tabular-nums text-ink/80">{specimens.length}</dd>
          </div>
        </dl>
      </header>

      <div className="mt-9 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="max-w-[62ch] text-base leading-relaxed text-ink/75">{craft.description}</p>

          <section id="features" className="mt-9">
            <h2 className="font-serif text-3xl">{t("whatWeLookAt")}</h2>
            <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink/65">
              {t("featuresIntro")}
            </p>
            <ol className="mt-5 divide-y divide-ink/15 border-y border-ink/15">
              {craft.features.map((feature) => (
                <li key={feature.slug} className="py-5">
                  <h3 className="font-serif text-xl">{feature.name}</h3>
                  <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/70">
                    {feature.description}
                  </p>
                  <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink/65">
                    <span className="font-semibold text-ink/75">{t("photograph")}</span>{" "}
                    {feature.photoGuidance}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:col-span-5" aria-labelledby="gi-record-title">
          <div className="border border-ink/20 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="gi-record-title" className="font-serif text-2xl">
                {t("giRecord")}
              </h2>
              <p className={`text-sm ${giPublished ? "text-verdigris" : "text-weld"}`}>
                {giPublished ? t("published") : t("notPublished")}
              </p>
            </div>

            {giPublished && gi ? (
              <>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-2xs font-semibold text-ink/65">
                      {t("registrationNumber")}
                    </dt>
                    <dd className="mt-1 text-ink/80">{gi.giNumber ?? t("notRecorded")}</dd>
                  </div>
                  <div>
                    <dt className="text-2xs font-semibold text-ink/65">{t("registrationYear")}</dt>
                    <dd className="mt-1 tabular-nums text-ink/80">
                      {gi.registrationYear ?? t("notRecorded")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-2xs font-semibold text-ink/65">{t("applicant")}</dt>
                    <dd className="mt-1 text-ink/80">{gi.applicant ?? t("notRecorded")}</dd>
                  </div>
                  <div>
                    <dt className="text-2xs font-semibold text-ink/65">{t("goodsClass")}</dt>
                    <dd className="mt-1 text-ink/80">{gi.goodsClass ?? t("notRecorded")}</dd>
                  </div>
                  <div>
                    <dt className="text-2xs font-semibold text-ink/65">{t("status")}</dt>
                    <dd className="mt-1 text-ink/80">{gi.status ?? t("notRecorded")}</dd>
                  </div>
                </dl>
                <p className="mt-4 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
                  {t("checkedBy", {
                    date: gi.verifiedAt ? formatDate(gi.verifiedAt) : t("notRecorded"),
                    name: gi.verifiedBy ?? t("aCurator"),
                  })}
                </p>
                {gi.sourceUrl ? (
                  <p className="mt-2 text-sm">
                    <a
                      href={gi.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline decoration-ink/30 underline-offset-4 hover:text-vat"
                    >
                      {gi.sourceTitle ?? t("openSource")}
                    </a>
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-ink/70">{t("giUnchecked")}</p>
            )}

            <p className="mt-5 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
              {t("giLimit")}
            </p>
          </div>

          <div className="mt-5 border-t border-ink/20 pt-4">
            <h2 className="font-serif text-xl">{t("cannotTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">{t("cannotBody")}</p>
          </div>
        </aside>
      </div>

      <section id="reference-pieces" className="mt-12 border-t border-ink/15 pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-serif text-3xl">{t("referencesTitle")}</h2>
          <p className="text-sm tabular-nums text-ink/65">
            {t("pieces", { count: specimens.length })}
          </p>
        </div>

        {specimens.length > 0 ? (
          <ul className="mt-5 divide-y divide-ink/15 border-y border-ink/15">
            {specimens.map((specimen) => (
              <SpecimenCard key={specimen.id} craftSlug={craft.slug} specimen={specimen} />
            ))}
          </ul>
        ) : (
          <div className="mt-5 border-y border-ink/15 py-6">
            <p className="max-w-[62ch] text-base leading-relaxed text-ink/70">
              {t("noReferences", { craft: craft.name })}
            </p>
          </div>
        )}
      </section>
    </article>
  );
}
