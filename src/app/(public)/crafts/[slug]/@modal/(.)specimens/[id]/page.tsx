import { notFound } from "next/navigation";
import { SpecimenDialog } from "@/features/crafts/components/specimen-dialog";
import { SpecimenSheet } from "@/features/crafts/components/specimen-sheet";
import { getSpecimenPage } from "@/features/crafts/queries";

type Props = { params: Promise<{ slug: string; id: string }> };

export default async function SpecimenModalPage({ params }: Props) {
  const { slug, id } = await params;
  const page = await getSpecimenPage(slug, id);

  if (!page) {
    notFound();
  }

  return (
    <SpecimenDialog closeHref={`/crafts/${slug}`} titleId="specimen-modal-title">
      <SpecimenSheet craft={page.craft} specimen={page.specimen} titleId="specimen-modal-title" />
    </SpecimenDialog>
  );
}
