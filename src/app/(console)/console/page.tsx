import type { Metadata } from "next";
import Link from "next/link";
import { getConsoleCounts, listSpecimensForConsole } from "@/features/specimens/queries";
import { listCraftsForConsole } from "@/features/crafts/console-queries";

export const metadata: Metadata = {
  title: "Curator console",
};

const linkClass = "underline decoration-ink/25 underline-offset-4 hover:text-vat";

export default async function ConsolePage() {
  const [counts, crafts, specimens] = await Promise.all([
    getConsoleCounts(),
    listCraftsForConsole(),
    listSpecimensForConsole(),
  ]);
  const recentDrafts = specimens.filter((item) => item.status === "draft").slice(0, 5);

  return (
    <div>
      <header className="border-b border-ink/15 pb-7">
        <p className="text-sm font-semibold text-vat">Curator and administrator tools</p>
        <h1 className="mt-3 max-w-[18ch] font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          The record before the claim.
        </h1>
        <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
          Edit the craft text, check GI provenance, and verify reference specimens. Every status
          change and metadata edit writes an audit row. A specimen must have an image and a second
          curator before it becomes public.
        </p>
      </header>

      <section aria-labelledby="console-counts" className="border-b border-ink/15 py-7">
        <h2 id="console-counts" className="text-sm font-semibold">
          Current register
        </h2>
        <dl className="mt-4 grid gap-5 sm:grid-cols-4">
          <div>
            <dt className="text-2xs font-semibold text-ink/70">Crafts</dt>
            <dd className="mt-1 font-serif text-3xl tabular-nums">{counts.crafts}</dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold text-ink/70">Published GI records</dt>
            <dd className="mt-1 font-serif text-3xl tabular-nums">{counts.giPublished}</dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold text-ink/70">Draft specimens</dt>
            <dd className="mt-1 font-serif text-3xl tabular-nums">
              {counts.specimensByStatus.draft}
            </dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold text-ink/70">Verified specimens</dt>
            <dd className="mt-1 font-serif text-3xl tabular-nums">
              {counts.specimensByStatus.verified}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-9 py-7 lg:grid-cols-12">
        <section className="lg:col-span-7" aria-labelledby="console-crafts">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="console-crafts" className="font-serif text-2xl">
              Crafts
            </h2>
            <Link href="/console/crafts" className={`text-sm ${linkClass}`}>
              Manage crafts
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
            {crafts.map((craft) => (
              <li
                key={craft.id}
                className="flex flex-wrap items-baseline justify-between gap-3 py-3"
              >
                <Link href={`/console/crafts/${craft.id}`} className={linkClass}>
                  {craft.name}
                </Link>
                <p className="text-sm text-ink/70">
                  {craft.verificationStatus} · GI{" "}
                  {craft.giStatus === "verified" ? "verified" : "unverified"}
                  {craft.giPublished ? " · published" : ""}
                </p>
              </li>
            ))}
            {crafts.length === 0 ? (
              <li className="py-4 text-sm text-ink/65">
                No crafts are loaded. Run the seed script before editing.
              </li>
            ) : null}
          </ul>
        </section>

        <section className="lg:col-span-5" aria-labelledby="console-drafts">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="console-drafts" className="font-serif text-2xl">
              Drafts to check
            </h2>
            <Link href="/console/specimens" className={`text-sm ${linkClass}`}>
              All specimens
            </Link>
          </div>
          {recentDrafts.length > 0 ? (
            <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
              {recentDrafts.map((item) => (
                <li key={item.id} className="py-3">
                  <Link href={`/console/specimens/${item.id}`} className={linkClass}>
                    {item.title}
                  </Link>
                  <p className="mt-1 text-sm text-ink/70">
                    {item.craftName} · {item.angleCount} image
                    {item.angleCount === 1 ? "" : "s"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 border-y border-ink/15 py-4 text-sm leading-relaxed text-ink/65">
              No drafts. Create a specimen, add the angles and provenance, then ask a second curator
              to verify it.
            </p>
          )}
          <Link
            href="/console/specimens/new"
            className="mt-5 inline-block bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink"
          >
            Create a specimen
          </Link>
        </section>
      </div>
    </div>
  );
}
