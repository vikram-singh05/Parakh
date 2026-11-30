import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CraftRegister } from "@/features/crafts/components/craft-register";
import { WeaveLoupe } from "@/features/crafts/components/weave-loupe";
import { getVerifiedSpecimenCounts, listPublicCrafts } from "@/features/crafts/queries";
import { landingPhotograph } from "@/features/crafts/reference-photograph";

const captureOrder = ["overall", "macro", "reverse", "border", "label"] as const;

const linkClass = "underline decoration-ink/25 underline-offset-4 transition-colors hover:text-vat";

export const revalidate = 60;

export default async function Home() {
  const t = await getTranslations("Home");
  const register = await getTranslations("CraftRegister");
  const [crafts, verifiedCounts] = await Promise.all([
    listPublicCrafts(),
    getVerifiedSpecimenCounts(),
  ]);
  const verifiedTotal = Object.values(verifiedCounts).reduce((total, count) => total + count, 0);
  const publishedGiTotal = crafts.filter(
    (craft) =>
      craft.gi?.isPublished &&
      craft.gi.verificationStatus === "verified" &&
      craft.gi.sourceUrl &&
      craft.gi.verifiedAt,
  ).length;
  const corpusNote =
    verifiedTotal === 0 && publishedGiTotal === 0
      ? t("corpusEmpty")
      : t("corpusCount", { verified: verifiedTotal, gi: publishedGiTotal });
  const canSay = t.raw("can") as string[];
  const cannotSay = t.raw("cannot") as string[];

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <section className="grid gap-10 border-b border-ink/15 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <div className="lg:col-span-7">
          <p className="text-sm font-semibold text-vat">{t("eyebrow")}</p>
          <h1 className="mt-5 max-w-[13ch] font-serif text-display tracking-tight">{t("title")}</h1>
          <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-ink/75">{t("intro")}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/inspect"
              className="bg-vat px-5 py-3 text-sm font-semibold text-paper hover:bg-ink"
            >
              {t("start")}
            </Link>
            <Link
              href="/crafts"
              className="border border-ink/30 px-5 py-3 text-sm font-semibold hover:border-vat hover:text-vat"
            >
              {t("browse")}
            </Link>
          </div>
          <p className="mt-4 text-sm text-ink/65">{t("guestNote")}</p>
        </div>

        <div className="lg:col-span-5">
          <WeaveLoupe photograph={landingPhotograph} />
        </div>
      </section>

      <section id="how-it-works" className="border-b border-ink/15 py-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-serif text-3xl">{t("howTitle")}</h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-ink/70">{t("howBody")}</p>
          </div>
          <ol className="grid gap-6 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-5">
            {captureOrder.map((angle, index) => (
              <li key={angle} className="border-t border-ink/25 pt-3">
                <p className="font-serif text-xl">
                  <span className="mr-2 text-2xs tabular-nums text-ink/65">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {t(`views.${angle}.title`)}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">
                  {t(`views.${angle}.note`)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-b border-ink/15 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl">{t("registerTitle")}</h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink/70">
              {t("registerBody")}
            </p>
          </div>
          <Link href="/crafts" className={`text-sm ${linkClass}`}>
            {t("openIndex")}
          </Link>
        </div>
        <div className="mt-7">
          <CraftRegister
            crafts={crafts}
            verifiedCounts={verifiedCounts}
            labels={{
              empty: register("empty"),
              craft: register("craft"),
              place: register("place"),
              giRecord: register("giRecord"),
              verifiedPieces: register("verifiedPieces"),
              published: register("published"),
              notPublished: register("notPublished"),
              verifiedNote: register("verifiedNote"),
            }}
          />
        </div>
      </section>

      <section id="limits" className="grid gap-10 border-b border-ink/15 py-12 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl">{t("canTitle")}</h2>
          <ul className="mt-4 space-y-3 text-base leading-relaxed text-ink/75">
            {canSay.map((item) => (
              <li key={item} className="border-l border-verdigris pl-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-2xl">{t("cannotTitle")}</h2>
          <ul className="mt-4 space-y-3 text-base leading-relaxed text-ink/75">
            {cannotSay.map((item) => (
              <li key={item} className="border-l border-weld pl-3">
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ink/65">
            {t("certificateNote")}
          </p>
        </div>
      </section>

      <section className="grid gap-8 py-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="font-serif text-3xl">{t("creditTitle")}</h2>
        </div>
        <div className="lg:col-span-8">
          <p className="max-w-[62ch] text-base leading-relaxed text-ink/70">{t("creditBody")}</p>
          <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink/65">{corpusNote}</p>
        </div>
      </section>
    </div>
  );
}
