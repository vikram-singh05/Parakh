import Link from "next/link";
import { formatPlace } from "../format";
import type { PublicCraftSummary } from "../public-types";

type Props = {
  crafts: PublicCraftSummary[];
  verifiedCounts: Record<string, number>;
  labels: {
    empty: string;
    craft: string;
    place: string;
    giRecord: string;
    verifiedPieces: string;
    published: string;
    notPublished: string;
    verifiedNote: string;
  };
};

const gridClass =
  "sm:grid sm:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] sm:items-center sm:gap-4";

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

export function CraftRegister({ crafts, verifiedCounts, labels }: Props) {
  if (crafts.length === 0) {
    return (
      <div className="card-surface p-6">
        <p className="max-w-[62ch] text-base leading-relaxed text-ink/70">{labels.empty}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-hidden rounded-3xl border border-ink/10 bg-surface/75 shadow-[0_30px_70px_-60px_rgba(22,32,46,0.7)]">
        <div
          aria-hidden="true"
          className={`hidden border-b border-ink/10 bg-paper/60 px-5 py-3 text-2xs font-semibold uppercase tracking-[0.14em] text-ink/65 sm:grid sm:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] sm:gap-4`}
        >
          <span>{labels.craft}</span>
          <span>{labels.place}</span>
          <span>{labels.giRecord}</span>
          <span className="text-right">{labels.verifiedPieces}</span>
        </div>

        <ul className="divide-y divide-ink/8">
          {crafts.map((craft) => {
            const published = Boolean(
              craft.gi?.isPublished &&
              craft.gi.verificationStatus === "verified" &&
              craft.gi.sourceUrl &&
              craft.gi.verifiedAt,
            );
            const verified = verifiedCounts[craft.slug] ?? 0;

            return (
              <li key={craft.slug} className="transition-colors hover:bg-paper/70">
                <Link
                  href={`/crafts/${craft.slug}`}
                  className={`group grid gap-2 px-5 py-4 ${gridClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-serif text-2xl leading-tight text-ink transition-colors group-hover:text-vat">
                        {craft.name}
                      </p>
                      <p className="mt-0.5 text-sm text-ink/65">{craft.category}</p>
                    </div>
                    <span className="mt-1 sm:hidden">
                      <ChevronIcon />
                    </span>
                  </div>

                  <p className="text-sm text-ink/70">
                    <span className="sr-only">{labels.place}: </span>
                    {formatPlace(craft.state, craft.district)}
                  </p>

                  <p className="flex items-center gap-2 text-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-medium ${
                        published ? "bg-verdigris/10 text-verdigris" : "bg-weld/10 text-weld"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${published ? "bg-verdigris" : "bg-weld"}`}
                      />
                      <span className="sr-only">{labels.giRecord}: </span>
                      {published ? labels.published : labels.notPublished}
                    </span>
                  </p>

                  <p className="flex items-center justify-between gap-2 text-sm tabular-nums text-ink/75 sm:justify-end">
                    <span>
                      <span className="sr-only">{labels.verifiedPieces}: </span>
                      {verified}
                    </span>
                    <span className="hidden sm:inline">
                      <ChevronIcon />
                    </span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="mt-3 px-1 text-sm leading-relaxed text-ink/65">{labels.verifiedNote}</p>
    </div>
  );
}
