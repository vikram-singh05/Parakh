import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/features/crafts/format";
import { requireRole } from "@/server/auth/require-role";
import { getSpecimenForConsole } from "@/features/specimens/queries";
import { SpecimenForm } from "@/features/specimens/components/specimen-form";
import { SpecimenTransitionForm } from "@/features/specimens/components/specimen-transition-form";
import { ReferenceImageUploader } from "@/features/specimens/components/reference-image-uploader";
import type { SpecimenFormRecord } from "@/features/specimens/schema";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const specimen = await getSpecimenForConsole(id);
  return { title: specimen ? `${specimen.title} · Console` : "Specimen not found" };
}

function label(value: string | null) {
  return value ?? "Not recorded";
}

export default async function ConsoleSpecimenPage({ params }: Props) {
  const { id } = await params;
  const [session, specimen] = await Promise.all([
    requireRole("curator", "admin"),
    getSpecimenForConsole(id),
  ]);

  if (!specimen) {
    notFound();
  }

  const isCreator = specimen.createdBy === session.user.id;
  const isDraft = specimen.status === "draft";
  const formRecord: SpecimenFormRecord = {
    id: specimen.id,
    craftId: specimen.craftId,
    craftName: specimen.craftName,
    title: specimen.title,
    description: specimen.description,
    maker: specimen.maker,
    workshop: specimen.workshop,
    place: specimen.place,
    period: specimen.period,
    materials: specimen.materials,
    technique: specimen.technique,
    dimensions: specimen.dimensions,
    provenanceNote: specimen.provenanceNote,
    sourceType: specimen.sourceType,
    sourceUrl: specimen.sourceUrl,
    licence: specimen.licence,
    licenceUrl: specimen.licenceUrl,
    creditLine: specimen.creditLine,
  };

  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-sm text-ink/65">
        <Link
          href="/console/specimens"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Specimens
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{specimen.title}</span>
      </nav>

      <header className="mt-6 flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/15 pb-5">
        <div>
          <p className="text-sm font-semibold capitalize text-vat">{specimen.status}</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">{specimen.title}</h1>
          <p className="mt-2 text-sm text-ink/65">
            {specimen.craftName} · {specimen.images.length} image
            {specimen.images.length === 1 ? "" : "s"}
          </p>
        </div>
        <Link
          href={`/crafts/${specimen.craftSlug}`}
          className="text-sm underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Open craft page
        </Link>
      </header>

      <div className="grid gap-9 py-7 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <section aria-labelledby="specimen-lifecycle">
            <h2 id="specimen-lifecycle" className="font-serif text-2xl">
              Verification
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Draft to verified to retired. The status change and its audit row are written in one
              transaction, so a status never exists without its history.
            </p>
            <SpecimenTransitionForm
              specimenId={specimen.id}
              status={specimen.status}
              imageCount={specimen.images.length}
              isCreator={isCreator}
            />
            {specimen.status === "verified" ? (
              <p className="mt-4 text-sm text-ink/65">
                Verified{" "}
                {specimen.verifiedAt ? formatDate(specimen.verifiedAt) : "date not recorded"} by{" "}
                {specimen.verifierName ?? "a curator"}.
              </p>
            ) : null}
          </section>

          <section aria-labelledby="specimen-images" className="mt-9 border-t border-ink/15 pt-7">
            <h2 id="specimen-images" className="font-serif text-2xl">
              Reference images
            </h2>
            <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/65">
              Each image is checked by magic bytes, re-encoded without EXIF, stored privately and
              embedded on the server. The database row keeps the checksum and model name.
            </p>
            {specimen.images.length === 0 ? (
              <p className="mt-4 border-y border-ink/15 py-4 text-sm text-ink/70">
                No images yet. A specimen cannot be verified without at least one.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
                {specimen.images.map((image) => (
                  <li key={image.id} className="py-3">
                    <p className="text-sm font-semibold capitalize">{image.angle}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink/70">{image.altText}</p>
                    <p className="mt-1 text-xs tabular-nums text-ink/70">
                      {image.width} × {image.height} · {(image.byteSize / 1024).toFixed(0)} KB ·
                      checksum {image.checksum.slice(0, 12)}…
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {isDraft ? <ReferenceImageUploader specimenId={specimen.id} /> : null}
          </section>

          <section aria-labelledby="specimen-record" className="mt-9 border-t border-ink/15 pt-7">
            <h2 id="specimen-record" className="font-serif text-2xl">
              Object record
            </h2>
            {isDraft ? (
              <SpecimenForm
                crafts={[
                  {
                    id: specimen.craftId,
                    slug: specimen.craftSlug,
                    name: specimen.craftName,
                  },
                ]}
                specimen={formRecord}
              />
            ) : (
              <dl className="mt-4 grid gap-x-6 gap-y-4 border-y border-ink/15 py-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-2xs font-semibold text-ink/70">Maker</dt>
                  <dd className="mt-1 text-ink/80">{label(specimen.maker)}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/70">Workshop</dt>
                  <dd className="mt-1 text-ink/80">{label(specimen.workshop)}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/70">Place</dt>
                  <dd className="mt-1 text-ink/80">{label(specimen.place)}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/70">Period</dt>
                  <dd className="mt-1 text-ink/80">{label(specimen.period)}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/70">Licence</dt>
                  <dd className="mt-1 text-ink/80">{specimen.licence}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold text-ink/70">Credit</dt>
                  <dd className="mt-1 text-ink/80">{specimen.creditLine}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-2xs font-semibold text-ink/70">Provenance</dt>
                  <dd className="mt-1 max-w-[62ch] leading-relaxed text-ink/75">
                    {specimen.provenanceNote}
                  </dd>
                </div>
              </dl>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5" aria-labelledby="specimen-side">
          <h2 id="specimen-side" className="font-serif text-xl">
            Source and licence
          </h2>
          <dl className="mt-3 space-y-3 border-y border-ink/15 py-4 text-sm">
            <div>
              <dt className="text-2xs font-semibold text-ink/70">Source type</dt>
              <dd className="mt-1 capitalize text-ink/80">
                {specimen.sourceType.replaceAll("_", " ")}
              </dd>
            </div>
            <div>
              <dt className="text-2xs font-semibold text-ink/70">Source URL</dt>
              <dd className="mt-1 break-words text-ink/80">
                {specimen.sourceUrl ? (
                  <a
                    href={specimen.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
                  >
                    {specimen.sourceUrl}
                  </a>
                ) : (
                  "Not recorded"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-2xs font-semibold text-ink/70">Licence URL</dt>
              <dd className="mt-1 break-words text-ink/80">{label(specimen.licenceUrl)}</dd>
            </div>
            <div>
              <dt className="text-2xs font-semibold text-ink/70">Created</dt>
              <dd className="mt-1 text-ink/80">{formatDate(specimen.createdAt)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-relaxed text-ink/70">
            The private blob path and embedding are never sent to the browser.
          </p>
        </aside>
      </div>
    </div>
  );
}
