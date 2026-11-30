import type { Metadata } from "next";
import Link from "next/link";
import { listSpecimenCraftOptions } from "@/features/specimens/queries";
import { SpecimenForm } from "@/features/specimens/components/specimen-form";

export const metadata: Metadata = { title: "New specimen · Console" };

export default async function NewSpecimenPage() {
  const crafts = await listSpecimenCraftOptions();

  return (
    <div className="max-w-4xl">
      <nav aria-label="Breadcrumb" className="text-sm text-ink/65">
        <Link
          href="/console/specimens"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Specimens
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">New</span>
      </nav>
      <h1 className="mt-6 font-serif text-4xl tracking-tight">New specimen</h1>
      <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink/70">
        Record the object and its provenance first. The next page accepts the reference images and
        creates the embeddings; the piece stays private until a second curator verifies it.
      </p>

      {crafts.length === 0 ? (
        <p className="mt-8 border-y border-ink/15 py-5 text-sm text-ink/70">
          There are no crafts to attach this specimen to. Run the seed script or create a craft
          first.
        </p>
      ) : (
        <SpecimenForm crafts={crafts} />
      )}
    </div>
  );
}
