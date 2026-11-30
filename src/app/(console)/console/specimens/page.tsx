import type { Metadata } from "next";
import Link from "next/link";
import { formatDate } from "@/features/crafts/format";
import { listSpecimensForConsole } from "@/features/specimens/queries";
import { SPECIMEN_STATUSES, type SpecimenStatus } from "@/features/specimens/state-machine";

export const metadata: Metadata = { title: "Specimens · Console" };

type Props = { searchParams: Promise<{ status?: string }> };

function isStatus(value: string | undefined): value is SpecimenStatus {
  return value !== undefined && (SPECIMEN_STATUSES as readonly string[]).includes(value);
}

export default async function ConsoleSpecimensPage({ searchParams }: Props) {
  const query = await searchParams;
  const status = isStatus(query.status) ? query.status : undefined;
  const specimens = await listSpecimensForConsole(status);

  return (
    <div>
      <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/15 pb-5">
        <div>
          <p className="text-sm font-semibold text-vat">Reference corpus</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">Specimens</h1>
        </div>
        <Link
          href="/console/specimens/new"
          className="bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink"
        >
          New specimen
        </Link>
      </header>

      <nav aria-label="Filter by status" className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link
          href="/console/specimens"
          className={
            status
              ? "underline decoration-ink/25 underline-offset-4 hover:text-vat"
              : "font-semibold text-vat"
          }
        >
          All
        </Link>
        {SPECIMEN_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/console/specimens?status=${value}`}
            className={
              status === value
                ? "font-semibold capitalize text-vat"
                : "capitalize underline decoration-ink/25 underline-offset-4 hover:text-vat"
            }
          >
            {value}
          </Link>
        ))}
      </nav>

      {specimens.length === 0 ? (
        <p className="mt-8 border-y border-ink/15 py-5 text-sm leading-relaxed text-ink/70">
          No specimens in this state. A specimen starts as a draft, needs at least one image, and is
          verified by a curator other than its creator.
        </p>
      ) : (
        <div className="mt-6">
          <div
            aria-hidden="true"
            className="hidden border-b border-ink/25 pb-2 text-2xs font-semibold text-ink/70 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-4"
          >
            <span>Specimen</span>
            <span>Craft</span>
            <span>Status</span>
            <span>Images</span>
          </div>
          <ul className="divide-y divide-ink/15">
            {specimens.map((item) => (
              <li
                key={item.id}
                className="grid gap-2 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-4"
              >
                <div>
                  <Link
                    href={`/console/specimens/${item.id}`}
                    className="font-serif text-xl underline decoration-ink/20 underline-offset-4 hover:text-vat"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-ink/70">
                    Created {formatDate(item.createdAt)}
                    {item.verifiedAt
                      ? ` · verified ${formatDate(item.verifiedAt)} by ${item.verifierName ?? "a curator"}`
                      : ""}
                  </p>
                </div>
                <p className="text-sm text-ink/70">{item.craftName}</p>
                <p className="text-sm capitalize text-ink/70">{item.status}</p>
                <p className="text-sm tabular-nums text-ink/70">{item.angleCount}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
