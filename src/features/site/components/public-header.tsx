import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getSession } from "@/server/auth/session";
import { AccountLink } from "./account-link";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";

const navLink =
  "whitespace-nowrap rounded-full px-3 py-2 text-ink/70 transition-colors hover:bg-ink/5 hover:text-ink";

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h9" />
      <path d="m8.5 4.5 3.5 3.5-3.5 3.5" />
    </svg>
  );
}

export async function PublicHeader() {
  const [t, session] = await Promise.all([getTranslations("Nav"), getSession()]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/80 backdrop-blur-xl print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-full text-ink transition-colors hover:text-vat"
        >
          <BrandMark className="size-7" />
          <span className="font-serif text-2xl leading-none tracking-tight">Parakh</span>
        </Link>

        <div className="order-2 flex items-center gap-2 md:order-3">
          <ThemeToggle />
          <AccountLink
            signedIn={Boolean(session)}
            label={session ? t("account") : t("signIn")}
            className="btn btn-primary btn-sm rounded-full"
          >
            <ArrowIcon />
          </AccountLink>
        </div>

        <nav
          aria-label={t("primary")}
          className="nav-scroll order-3 -mx-5 flex w-[calc(100%+2.5rem)] items-center gap-1 overflow-x-auto px-5 md:order-2 md:mx-0 md:w-auto md:overflow-visible"
        >
          <Link href="/crafts" className={navLink}>
            {t("crafts")}
          </Link>
          <Link href="/gi" className={navLink}>
            {t("gi")}
          </Link>
          <Link href="/inspect" className={navLink}>
            {t("inspect")}
          </Link>
          <Link href="/inspections" className={navLink}>
            {t("inspections")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
