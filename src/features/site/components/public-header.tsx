import Link from "next/link";
import { getTranslations } from "next-intl/server";

const linkClass = "underline decoration-ink/25 underline-offset-4 transition-colors hover:text-vat";

export async function PublicHeader() {
  const t = await getTranslations("Nav");

  return (
    <header className="border-b border-ink/15 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-8">
        <Link href="/" className="font-serif text-2xl leading-none tracking-tight">
          Parakh
        </Link>
        <nav
          aria-label={t("primary")}
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"
        >
          <Link href="/crafts" className={linkClass}>
            {t("crafts")}
          </Link>
          <Link href="/gi" className={linkClass}>
            {t("gi")}
          </Link>
          <Link href="/inspect" className={linkClass}>
            {t("inspect")}
          </Link>
          <Link href="/inspections" className={linkClass}>
            {t("inspections")}
          </Link>
          <Link href="/sign-in" className={linkClass}>
            {t("signIn")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
