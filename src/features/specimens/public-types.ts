import type { SpecimenManifest } from "@/server/data/schema";

export type PublicSpecimenAngle = {
  angle: string;
  altText: string;
};

export type PublicSpecimen = {
  id: string;
  craftSlug: string;
  title: string;
  maker: string | null;
  workshop: string | null;
  place: string | null;
  period: string | null;
  materials: string | null;
  technique: string | null;
  dimensions: string | null;
  provenanceNote: string;
  sourceType: string;
  sourceUrl: string | null;
  licence: string;
  licenceUrl: string | null;
  creditLine: string;
  dateChecked: Date;
  checkedBy: string;
  angles: PublicSpecimenAngle[];
  notes: string | null;
};

export function publicSpecimenFromManifest(manifest: SpecimenManifest): PublicSpecimen {
  return {
    id: manifest.id,
    craftSlug: manifest.craftSlug,
    title: manifest.title,
    maker: manifest.maker,
    workshop: manifest.workshop,
    place: manifest.place,
    period: manifest.period,
    materials: manifest.materials,
    technique: manifest.technique,
    dimensions: manifest.dimensions,
    provenanceNote: manifest.provenanceNote,
    sourceType: manifest.sourceType,
    sourceUrl: manifest.sourceUrl,
    licence: manifest.licence,
    licenceUrl: manifest.licenceUrl,
    creditLine: manifest.creditLine,
    dateChecked: new Date(`${manifest.dateChecked}T00:00:00.000Z`),
    checkedBy: manifest.checkedBy,
    angles: manifest.angles.map((angle) => ({
      angle: angle.angle,
      altText: `${manifest.title}, ${angle.angle} view`,
    })),
    notes: manifest.notes,
  };
}
