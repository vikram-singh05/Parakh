import type { Metadata } from "next";
import Link from "next/link";
import { listCraftsForConsole } from "@/features/crafts/console-queries";

export const metadata: Metadata = { title: "Crafts · Console" };

export default async function ConsoleCraftsPage() {
  const crafts = await listCraftsForConsole();

  return (
    <div>
      <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/15 pb-5">
        <div>
          <p className="text-sm font-semibold text-vat">Register</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">Crafts</h1>
        </div>
        <Link
          href="/console/crafts/new"
          className="bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink"
        >
          New craft
        </Link>
      </header>

      {crafts.length === 0 ? (
        <p className="mt-8 border-y border-ink/15 py-5 text-sm text-ink/70">
          No crafts yet. Run the seed script or add a craft.
        </p>
      ) : (
        <div className="mt-6">
          <div
            aria-hidden="true"
            className="hidden border-b border-ink/25 pb-2 text-2xs font-semibold text-ink/70 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-4"
          >
            <span>Craft</span>
            <span>Place</span>
            <span>Craft text</span>
            <span>GI record</span>
          </div>
          <ul className="divide-y divide-ink/15">
            {crafts.map((craft) => (
              <li
                key={craft.id}
                className="grid gap-2 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-4"
              >
                <div>
                  <Link
                    href={`/console/crafts/${craft.id}`}
                    className="font-serif text-xl underline decoration-ink/20 underline-offset-4 hover:text-vat"
                  >
                    {craft.name}
                  </Link>
                  <p className="mt-1 text-sm text-ink/70">{craft.category}</p>
                </div>
                <p className="text-sm text-ink/70">
                  {[craft.district, craft.state].filter(Boolean).join(", ") || "Not recorded"}
                </p>
                <p className="text-sm text-ink/70">{craft.verificationStatus}</p>
                <p className="text-sm text-ink/70">
                  {craft.giStatus ?? "none"}
                  {craft.giPublished ? " · published" : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
