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

export default async function InspectionsPage() {
  const t = await getTranslations("History");
  const viewer = await getViewer();
  const rows = await getInspectionHistory({
    userId: viewer.session?.user.id ?? null,
    guestTokenHash: viewer.guestTokenHash,
  });

  return (
    <article className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label={t("breadcrumb")} className="text-sm text-ink/65">
        <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{t("crumb")}</span>
      </nav>

      <header className="mt-7 flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-7">
        <div>
          <h1 className="font-serif text-4xl leading-tight tracking-tight">{t("title")}</h1>
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink/70">
            {viewer.session ? t("accountIntro") : t("guestIntro")}
          </p>
        </div>
        <Link
          href="/inspect"
          className="inline-flex min-h-11 items-center bg-vat px-4 text-sm font-semibold text-paper hover:bg-ink"
        >
          {t("new")}
        </Link>
      </header>

      <div className="mt-7">
        <HistoryList rows={rows} />
      </div>
    </article>
  );
}
