import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SpecimenSheet } from "@/features/crafts/components/specimen-sheet";
import { getSpecimenPage, listVerifiedSpecimenParams } from "@/features/crafts/queries";

type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateStaticParams() {
  return listVerifiedSpecimenParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const page = await getSpecimenPage(slug, id);

  if (!page) {
    return { title: "Specimen not found" };
  }

  return {
    title: page.specimen.title,
    description: `A verified reference piece for ${page.craft.name}.`,
  };
}

export default async function SpecimenPage({ params }: Props) {
  const { slug, id } = await params;
  const page = await getSpecimenPage(slug, id);

  if (!page) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-x-2 text-sm text-ink/65">
        <Link
          href="/crafts"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Crafts
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/crafts/${slug}`}
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          {page.craft.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Specimen</span>
      </nav>

      <div className="mt-7">
        <SpecimenSheet craft={page.craft} specimen={page.specimen} titleTag="h1" />
      </div>

      <p className="mt-7 text-sm">
        <Link
          href={`/crafts/${slug}`}
          className="underline decoration-ink/30 underline-offset-4 hover:text-vat"
        >
          Back to {page.craft.name}
        </Link>
      </p>
    </div>
  );
}
