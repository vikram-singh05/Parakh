import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function PublicFooter() {
  const t = await getTranslations();

  return (
    <footer className="border-t border-ink/15 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-9 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-md">
          <p className="font-serif text-xl">Parakh</p>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">{t("Footer.description")}</p>
          <p className="mt-3 text-2xs leading-relaxed text-ink/65">{t("Footer.limit")}</p>
        </div>
        <nav aria-label={t("Nav.footer")} className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link
            href="/crafts"
            className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
          >
            {t("Nav.crafts")}
          </Link>
          <Link
            href="/gi"
            className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
          >
            {t("Nav.gi")}
          </Link>
          <Link
            href="/privacy"
            className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
          >
            {t("Nav.privacy")}
          </Link>
          <Link
            href="/sign-in"
            className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
          >
            {t("Nav.signIn")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
