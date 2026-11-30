import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { formatDate, formatPlace } from "@/features/crafts/format";
import { filterGiRecords, listGiStates } from "@/features/gi/filter";
import { getPublishedGiRecords } from "@/features/gi/queries";
import { errorCode, logger } from "@/server/logger";
import { parseGiSearch } from "@/features/gi/search-params";

export const metadata: Metadata = {
  title: "GI register",
  description:
    "Published Geographical Indication records for the crafts in the Parakh register, with their official source and checked date.",
};

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ q?: string | string[]; state?: string | string[] }>;
};

const labelClass = "block text-sm font-semibold";
const fieldClass =
  "mt-1 min-h-11 w-full border border-ink/30 bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink/65";

export default async function GiPage({ searchParams }: Props) {
  const t = await getTranslations("Gi");
  const params = await searchParams;
  const filters = parseGiSearch(params);
  let records: Awaited<ReturnType<typeof getPublishedGiRecords>>;

  try {
    records = await getPublishedGiRecords();
  } catch (error) {
    logger.error("GI register query failed.", { reason: errorCode(error) });

    return (
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <nav aria-label={t("breadcrumb")} className="text-sm text-ink/65">
          <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
            Parakh
          </Link>{" "}
          <span aria-hidden="true">/</span> <span aria-current="page">{t("title")}</span>
        </nav>
        <h1 className="mt-7 font-serif text-3xl tracking-tight sm:text-4xl">{t("title")}</h1>
        <div className="mt-8 border-y border-madder/40 py-8">
          <h2 className="font-serif text-2xl">{t("errorTitle")}</h2>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink/70">
            {t("errorBody")}
          </p>
          <Link
            href="/gi"
            className="mt-5 inline-block bg-vat px-5 py-3 text-sm font-semibold text-paper hover:bg-ink"
          >
            {t("tryAgain")}
          </Link>
        </div>
      </div>
    );
  }

  const filtered = filterGiRecords(records, filters);
  const states = listGiStates(records);
  const hasFilters = Boolean(filters.query || filters.state);
  const currentState = filters.state ?? "";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label={t("breadcrumb")} className="text-sm text-ink/65">
        <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{t("title")}</span>
      </nav>

      <div className="mt-7 grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h1 className="max-w-[16ch] font-serif text-3xl tracking-tight sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-ink/70">{t("intro")}</p>
        </div>
        <p className="text-sm tabular-nums text-ink/65 lg:col-span-4 lg:text-right">
          {t("count", { filtered: filtered.length, total: records.length })}
        </p>
      </div>

      <form
        method="get"
        action="/gi"
        className="mt-8 grid gap-4 border-y border-ink/20 py-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-end"
      >
        <div>
          <label htmlFor="gi-q" className={labelClass}>
            {t("search")}
          </label>
          <input
            id="gi-q"
            name="q"
            type="search"
            defaultValue={filters.query ?? ""}
            placeholder={t("searchPlaceholder")}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="gi-state" className={labelClass}>
            {t("state")}
          </label>
          <select id="gi-state" name="state" defaultValue={currentState} className={fieldClass}>
            <option value="">{t("allStates")}</option>
            {states.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="min-h-11 bg-vat px-5 text-sm font-semibold text-paper hover:bg-ink"
          >
            {t("filter")}
          </button>
          {hasFilters ? (
            <Link
              href="/gi"
              className="text-sm underline decoration-ink/25 underline-offset-4 hover:text-vat"
            >
              {t("clear")}
            </Link>
          ) : null}
        </div>
      </form>

      {records.length === 0 ? (
        <div className="mt-8 border-b border-ink/15 py-8">
          <h2 className="font-serif text-2xl">{t("emptyTitle")}</h2>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink/70">
            {t("emptyBody")}
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 border-b border-ink/15 py-8">
          <h2 className="font-serif text-2xl">{t("noMatchTitle")}</h2>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink/70">
            {t("noMatchBody")}
          </p>
          <Link
            href="/gi"
            className="mt-4 inline-block text-sm underline decoration-ink/30 underline-offset-4 hover:text-vat"
          >
            {t("clearFilters")}
          </Link>
        </div>
      ) : (
        <ul className="mt-6 border-b border-ink/15">
          {filtered.map((record) => (
            <li
              key={record.id}
              className="grid gap-4 border-t border-ink/15 py-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-8"
            >
              <div>
                <Link
                  href={`/crafts/${record.craftSlug}`}
                  className="font-serif text-2xl underline decoration-ink/20 underline-offset-4 hover:text-vat"
                >
                  {record.craftName}
                </Link>
                <p className="mt-1 text-sm text-ink/65">
                  {formatPlace(record.craftState, record.craftDistrict)}
                  {record.goodsClass ? ` · ${record.goodsClass}` : ""}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <dt className="text-2xs font-semibold text-ink/65">{t("registration")}</dt>
                  <dd className="mt-1 text-ink/80">{record.giNumber ?? t("notRecorded")}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/65">{t("year")}</dt>
                  <dd className="mt-1 tabular-nums text-ink/80">
                    {record.registrationYear ?? t("notRecorded")}
                  </dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/65">{t("applicant")}</dt>
                  <dd className="mt-1 text-ink/80">{record.applicant ?? t("notRecorded")}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/65">{t("status")}</dt>
                  <dd className="mt-1 text-ink/80">{record.status ?? t("notRecorded")}</dd>
                </div>
              </dl>

              <div className="text-sm">
                <p className="text-2xs font-semibold text-ink/65">{t("sourceCheck")}</p>
                <p className="mt-1 text-ink/80">
                  {record.verifiedAt ? formatDate(record.verifiedAt) : t("dateNotRecorded")}
                </p>
                {record.sourceUrl ? (
                  <a
                    href={record.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block underline decoration-ink/30 underline-offset-4 hover:text-vat"
                  >
                    {record.sourceTitle ?? t("openRecord")}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-ink/65">{t("footerNote")}</p>
    </div>
  );
}
