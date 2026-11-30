import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = {
  title: "Offline · Parakh",
  robots: { index: false, follow: false },
};

export default async function OfflinePage() {
  const t = await getTranslations("Offline");
  const linkClass =
    "underline decoration-ink/25 underline-offset-4 hover:text-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vat";

  return (
    <article className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold text-vat">{t("eyebrow")}</p>
      <h1 className="mt-4 font-serif text-4xl leading-tight tracking-tight">{t("title")}</h1>
      <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-ink/75">{t("body")}</p>
      <nav aria-label={t("eyebrow")} className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm">
        <Link href="/crafts" className={linkClass}>
          {t("crafts")}
        </Link>
        <Link href="/gi" className={linkClass}>
          {t("gi")}
        </Link>
        <Link href="/" className={linkClass}>
          {t("home")}
        </Link>
      </nav>
      <p className="mt-8 border-t border-ink/15 pt-5 text-sm leading-relaxed text-ink/65">
        {t("tip")}
      </p>
    </article>
  );
}
