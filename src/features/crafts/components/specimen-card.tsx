import Link from "next/link";
import type { PublicSpecimen } from "@/features/specimens/public-types";

export function SpecimenCard({
  craftSlug,
  specimen,
}: {
  craftSlug: string;
  specimen: PublicSpecimen;
}) {
  return (
    <li>
      <Link
        href={`/crafts/${craftSlug}/specimens/${specimen.id}`}
        className="grid gap-2 py-5 transition-colors hover:text-vat sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-5"
      >
        <div>
          <p className="font-serif text-xl">{specimen.title}</p>
          <p className="mt-1 text-sm text-ink/65">
            {specimen.place ?? "Place not recorded"} · {specimen.period ?? "Date not recorded"}
          </p>
        </div>
        <span className="text-sm underline decoration-ink/25 underline-offset-4">
          {specimen.angles.length} {specimen.angles.length === 1 ? "angle" : "angles"}
        </span>
      </Link>
    </li>
  );
}
