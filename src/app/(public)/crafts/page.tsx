import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CraftRegister } from "@/features/crafts/components/craft-register";
import { getVerifiedSpecimenCounts, listPublicCrafts } from "@/features/crafts/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Craft register",
  description:
    "Four Indian craft traditions, with the features we photograph, their GI record status and verified reference pieces.",
};

export default async function CraftsPage() {
  const t = await getTranslations("Crafts");
  const register = await getTranslations("CraftRegister");
  const [crafts, verifiedCounts] = await Promise.all([
    listPublicCrafts(),
    getVerifiedSpecimenCounts(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <nav aria-label={t("breadcrumb")} className="text-sm text-ink/70">
        <Link href="/" className="link-underline">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{t("crumb")}</span>
      </nav>

      <header className="mt-7 max-w-3xl">
        <p className="eyebrow">
          <span aria-hidden="true" className="size-2 rounded-full bg-vat" />
          {t("crumb")}
        </p>
        <h1 className="mt-5 max-w-[16ch] font-serif text-4xl leading-[1.03] tracking-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-ink/70">{t("intro")}</p>
      </header>

      <div className="mt-9">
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

      <p className="mt-8 max-w-[62ch] text-sm leading-relaxed text-ink/70">
        {t("registerNote")}{" "}
        <Link href="/gi" className="link-underline">
          {t("giRegister")}
        </Link>{" "}
        {t("registerNoteEnd")}
      </p>
    </div>
  );
}
