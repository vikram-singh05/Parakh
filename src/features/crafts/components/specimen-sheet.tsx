import { formatDate } from "../format";
import type { PublicSpecimen } from "@/features/specimens/public-types";

function label(value: string | null, fallback = "Not recorded") {
  return value ?? fallback;
}

export function SpecimenSheet({
  craft,
  specimen,
  titleId = "specimen-record-title",
  titleTag = "h2",
}: {
  craft: { name: string };
  specimen: PublicSpecimen;
  titleId?: string;
  titleTag?: "h1" | "h2";
}) {
  const Title = titleTag;
  const sourceType = specimen.sourceType.replaceAll("_", " ");

  return (
    <article>
      <p className="text-sm font-semibold text-verdigris">Verified reference piece</p>
      <Title id={titleId} className="mt-2 font-serif text-3xl leading-tight">
        {specimen.title}
      </Title>
      <p className="mt-2 text-sm text-ink/65">
        {craft.name} · checked {formatDate(specimen.dateChecked)} by {specimen.checkedBy}
      </p>

      <p className="mt-5 max-w-[62ch] text-base leading-relaxed text-ink/75">
        {specimen.provenanceNote}
      </p>

      <dl className="mt-6 grid gap-x-6 gap-y-4 border-y border-ink/15 py-5 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Maker</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.maker)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Workshop</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.workshop)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Place</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.place)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Period</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.period)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Materials</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.materials)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Technique</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.technique)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Dimensions</dt>
          <dd className="mt-1 text-ink/80">{label(specimen.dimensions)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold text-ink/65">Source type</dt>
          <dd className="mt-1 capitalize text-ink/80">{sourceType}</dd>
        </div>
      </dl>

      <div className="mt-5 grid gap-4 text-sm leading-relaxed text-ink/70 sm:grid-cols-2">
        <div>
          <p className="text-2xs font-semibold text-ink/65">Angles recorded</p>
          <p className="mt-1 capitalize">
            {specimen.angles.length > 0
              ? specimen.angles.map((angle) => angle.angle).join(", ")
              : "No photographs recorded"}
          </p>
        </div>
        <div>
          <p className="text-2xs font-semibold text-ink/65">Licence</p>
          <p className="mt-1">
            {specimen.licenceUrl ? (
              <a
                href={specimen.licenceUrl}
                target="_blank"
                rel="license noreferrer"
                className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
              >
                {specimen.licence}
              </a>
            ) : (
              specimen.licence
            )}
          </p>
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-ink/65">{specimen.creditLine}</p>

      {specimen.sourceUrl ? (
        <p className="mt-4 text-sm">
          <a
            href={specimen.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-ink/30 underline-offset-4 hover:text-vat"
          >
            Open the source record
          </a>
        </p>
      ) : null}

      {specimen.notes ? (
        <p className="mt-5 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
          {specimen.notes}
        </p>
      ) : null}

      <p className="mt-6 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
        A verified reference piece is a checked comparison record. It does not certify another
        object, a seller or a GI tag.
      </p>
    </article>
  );
}
