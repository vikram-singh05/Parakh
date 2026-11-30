import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { HistoryRow } from "../queries";
import type { ReportBand } from "../report-types";

const bands: ReportBand[] = ["consistent", "mixed", "inconsistent", "inconclusive"];

export async function HistoryList({ rows }: { rows: HistoryRow[] }) {
  const t = await getTranslations("History");

  if (rows.length === 0) {
    return (
      <div className="border-y border-ink/15 py-8">
        <p className="max-w-[58ch] text-base leading-relaxed text-ink/70">{t("empty")}</p>
        <Link
          href="/inspect"
          className="mt-4 inline-flex min-h-11 items-center bg-vat px-4 text-sm font-semibold text-paper hover:bg-ink"
        >
          {t("start")}
        </Link>
      </div>
    );
  }

  return (
    <ol className="divide-y divide-ink/15 border-y border-ink/15">
      {rows.map((row) => {
        const band = bands.includes(row.band as ReportBand) ? (row.band as ReportBand) : null;
        return (
          <li key={row.id}>
            <Link
              href={`/inspections/${row.id}`}
              className="flex flex-col gap-2 py-5 hover:text-vat sm:flex-row sm:items-baseline sm:justify-between"
            >
              <div>
                <p className="font-serif text-xl">{row.craftName ?? t("unknownCraft")}</p>
                <p className="mt-1 text-sm text-ink/70">
                  {t(`status.${row.status}`)}
                  {band ? ` · ${t(`bands.${band}.short`)}` : ""}
                </p>
              </div>
              <time
                dateTime={row.createdAt.toISOString()}
                className="text-sm tabular-nums text-ink/70"
              >
                {row.createdAt.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </time>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
