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

const rowClass =
  "grid gap-2 border-b border-ink/15 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-4";

export function CraftRegister({ crafts, verifiedCounts, labels }: Props) {
  if (crafts.length === 0) {
    return (
      <div className="border-y border-ink/15 py-6">
        <p className="max-w-[62ch] text-base leading-relaxed text-ink/70">{labels.empty}</p>
      </div>
    );
  }

  return (
    <div>
      <div
        aria-hidden="true"
        className="hidden border-b border-ink/25 pb-2 text-2xs font-semibold text-ink/65 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-4"
      >
        <span>{labels.craft}</span>
        <span>{labels.place}</span>
        <span>{labels.giRecord}</span>
        <span>{labels.verifiedPieces}</span>
      </div>

      <ul>
        {crafts.map((craft) => {
          const published = Boolean(
            craft.gi?.isPublished &&
            craft.gi.verificationStatus === "verified" &&
            craft.gi.sourceUrl &&
            craft.gi.verifiedAt,
          );
          const verified = verifiedCounts[craft.slug] ?? 0;

          return (
            <li key={craft.slug} className={rowClass}>
              <div>
                <Link
                  href={`/crafts/${craft.slug}`}
                  className="font-serif text-2xl leading-tight underline decoration-ink/20 underline-offset-4 hover:text-vat"
                >
                  {craft.name}
                </Link>
                <p className="mt-1 text-sm text-ink/65">{craft.category}</p>
              </div>
              <p className="text-sm text-ink/75">
                <span className="sr-only">{labels.place}: </span>
                {formatPlace(craft.state, craft.district)}
              </p>
              <p className={`text-sm ${published ? "text-verdigris" : "text-weld"}`}>
                <span className="sr-only">{labels.giRecord}: </span>
                {published ? labels.published : labels.notPublished}
              </p>
              <p className="text-sm tabular-nums text-ink/75">
                <span className="sr-only">{labels.verifiedPieces}: </span>
                {verified}
              </p>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-sm leading-relaxed text-ink/65">{labels.verifiedNote}</p>
    </div>
  );
}
