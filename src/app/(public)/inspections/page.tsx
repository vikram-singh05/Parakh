import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getViewer } from "@/features/inspections/access";
import { HistoryList } from "@/features/inspections/components/history-list";
import { getInspectionHistory } from "@/features/inspections/queries";

export const metadata: Metadata = {
  title: "Your inspections",
  description: "Reports from this browser or your Parakh account.",
};

export const dynamic = "force-dynamic";

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-4"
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

export default async function InspectionsPage() {
  const t = await getTranslations("History");
  const viewer = await getViewer();
  const rows = await getInspectionHistory({
    userId: viewer.session?.user.id ?? null,
    guestTokenHash: viewer.guestTokenHash,
  });

  return (
    <article className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-12">
      <nav aria-label={t("breadcrumb")} className="text-sm text-ink/70">
        <Link href="/" className="link-underline">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{t("crumb")}</span>
      </nav>

      <header className="mt-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">
            <span aria-hidden="true" className="size-2 rounded-full bg-vat" />
            {t("crumb")}
          </p>
          <h1 className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight">{t("title")}</h1>
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink/70">
            {viewer.session ? t("accountIntro") : t("guestIntro")}
          </p>
        </div>
        <Link href="/inspect" className="btn btn-primary btn-sm">
          {t("new")}
          <ArrowIcon />
        </Link>
      </header>

      <div className="mt-8">
        <HistoryList rows={rows} />
      </div>
    </article>
  );
}
