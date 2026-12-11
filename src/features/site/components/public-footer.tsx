import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getSession } from "@/server/auth/session";
import { AccountLink } from "./account-link";
import { BrandMark } from "./brand-mark";

const linkClass = "text-sm text-ink/70 transition-colors hover:text-vat";

export async function PublicFooter() {
  const [t, session] = await Promise.all([getTranslations(), getSession()]);

  return (
    <footer className="mt-4 border-t border-ink/10 print:hidden">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <Link href="/" className="flex items-center gap-2.5 text-ink hover:text-vat">
              <BrandMark className="size-7" />
              <span className="font-serif text-2xl leading-none tracking-tight">Parakh</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink/70">
              {t("Footer.description")}
            </p>
          </div>

          <nav aria-label={t("Nav.footer")} className="space-y-3">
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/65">
              {t("Footer.explore")}
            </p>
            <div className="flex flex-col items-start gap-2.5">
              <Link href="/crafts" className={linkClass}>
                {t("Nav.crafts")}
              </Link>
              <Link href="/gi" className={linkClass}>
                {t("Nav.gi")}
              </Link>
              <Link href="/inspect" className={linkClass}>
                {t("Nav.inspect")}
              </Link>
              <Link href="/inspections" className={linkClass}>
                {t("Nav.inspections")}
              </Link>
            </div>
          </nav>

          <div className="space-y-3">
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/65">
              {t("Footer.limits")}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-ink/65">{t("Footer.limit")}</p>
            <div className="flex flex-col items-start gap-2.5">
              <Link href="/privacy" className={linkClass}>
                {t("Nav.privacy")}
              </Link>
              <AccountLink
                signedIn={Boolean(session)}
                label={session ? t("Nav.account") : t("Nav.signIn")}
                className={linkClass}
              />
            </div>
          </div>
        </div>

        <p className="mt-10 border-t border-ink/10 pt-5 text-2xs text-ink/65">
          Parakh · inspection notes for Indian handicrafts
        </p>
      </div>
    </footer>
  );
}
