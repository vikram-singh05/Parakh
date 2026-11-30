import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { HistoryRow } from "../queries";
import type { ReportBand } from "../report-types";

const bands: ReportBand[] = ["consistent", "mixed", "inconsistent", "inconclusive"];

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-4 shrink-0 text-ink/25 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-vat"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  );
}

export async function HistoryList({ rows }: { rows: HistoryRow[] }) {
  const t = await getTranslations("History");

  if (rows.length === 0) {
    return (
      <div className="card-surface p-6 sm:p-8">
        <p className="max-w-[58ch] text-base leading-relaxed text-ink/70">{t("empty")}</p>
        <Link href="/inspect" className="btn btn-primary btn-sm mt-5">
          {t("start")}
        </Link>
      </div>
    );
  }

  return (
    <ol className="card-surface divide-y divide-ink/8 overflow-hidden">
      {rows.map((row) => {
        const band = bands.includes(row.band as ReportBand) ? (row.band as ReportBand) : null;
        return (
          <li key={row.id}>
            <Link
              href={`/inspections/${row.id}`}
              className="group flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-paper/60 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <div>
                <p className="font-serif text-xl transition-colors group-hover:text-vat">
                  {row.craftName ?? t("unknownCraft")}
                </p>
                <p className="mt-1 text-sm text-ink/65">
                  {t(`status.${row.status}`)}
                  {band ? ` · ${t(`bands.${band}.short`)}` : ""}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <time
                  dateTime={row.createdAt.toISOString()}
                  className="text-sm tabular-nums text-ink/65"
                >
                  {row.createdAt.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
                <ChevronIcon />
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
