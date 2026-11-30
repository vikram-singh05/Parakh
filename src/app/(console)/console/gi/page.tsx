import type { Metadata } from "next";
import Link from "next/link";
import { listGiRecordsForConsole } from "@/features/crafts/console-queries";

export const metadata: Metadata = { title: "GI records · Console" };

export default async function ConsoleGiPage() {
  const records = await listGiRecordsForConsole();

  return (
    <div>
      <header className="border-b border-ink/15 pb-5">
        <p className="text-sm font-semibold text-vat">Geographical Indications</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">GI records</h1>
        <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink/70">
          A record needs an official source URL before it can be verified, and a checked date before
          it can be published. Never fill a registration number or year from memory.
        </p>
      </header>

      {records.length === 0 ? (
        <p className="mt-8 border-y border-ink/15 py-5 text-sm text-ink/70">
          No GI records yet. Open a craft to add one from its page.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
          {records.map((record) => (
            <li key={record.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <Link
                  href={`/console/crafts/${record.craftId}#gi`}
                  className="font-serif text-xl underline decoration-ink/20 underline-offset-4 hover:text-vat"
                >
                  {record.craftName}
                </Link>
                <p className="text-sm text-ink/70">
                  {record.verificationStatus}
                  {record.isPublished ? " · published" : " · not published"}
                </p>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                {record.giNumber ? `No. ${record.giNumber}` : "Registration number not recorded"}
                {record.registrationYear ? ` · ${record.registrationYear}` : ""}
              </p>
              <p className="mt-1 text-sm text-ink/70">
                {record.sourceUrl ? (
                  <a
                    href={record.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
                  >
                    {record.sourceTitle ?? record.sourceUrl}
                  </a>
                ) : (
                  "No source URL"
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
