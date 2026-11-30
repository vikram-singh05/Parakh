import "server-only";
import { loadCraftData, loadSpecimenManifests } from "@/server/data/loader";
import { errorCode, logger } from "@/server/logger";
import { getPublicCraftDetail, listPublicCraftSummaries } from "@/features/crafts/public-queries";
import {
  publicCraftDetailFromJson,
  publicCraftSummaryFromJson,
  type PublicCraftDetail,
  type PublicCraftSummary,
} from "@/features/crafts/public-types";
import {
  getVerifiedSpecimen,
  getVerifiedSpecimenCountsFromDb,
  listVerifiedSpecimenParamsFromDb,
  listVerifiedSpecimensForCraft,
} from "@/features/specimens/public-queries";
import { publicSpecimenFromManifest, type PublicSpecimen } from "@/features/specimens/public-types";

function byName(a: PublicCraftSummary, b: PublicCraftSummary) {
  return a.name.localeCompare(b.name);
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listPublicCrafts(): Promise<PublicCraftSummary[]> {
  try {
    const databaseCrafts = await listPublicCraftSummaries();
    if (databaseCrafts.length > 0) {
      return databaseCrafts;
    }
  } catch (error) {
    logger.warn("Could not read crafts from Postgres; using curated files.", {
      reason: errorCode(error),
    });
  }

  return (await loadCraftData()).map(publicCraftSummaryFromJson).sort(byName);
}

export async function listVerifiedSpecimenParams(): Promise<{ slug: string; id: string }[]> {
  const specimens = await loadSpecimenManifests();
  const params = specimens
    .filter((specimen) => specimen.status === "verified")
    .map((specimen) => ({ slug: specimen.craftSlug, id: specimen.id }));

  try {
    params.push(...(await listVerifiedSpecimenParamsFromDb()));
  } catch (error) {
    logger.warn("Could not read verified specimen params from Postgres; using curated files.", {
      reason: errorCode(error),
    });
  }

  return params.filter(
    (item, index) => params.findIndex((other) => other.id === item.id) === index,
  );
}

export async function getVerifiedSpecimenCounts(): Promise<Record<string, number>> {
  const specimens = await loadSpecimenManifests();
  const counts: Record<string, number> = {};

  for (const specimen of specimens) {
    if (specimen.status === "verified") {
      counts[specimen.craftSlug] = (counts[specimen.craftSlug] ?? 0) + 1;
    }
  }

  try {
    const databaseCounts = await getVerifiedSpecimenCountsFromDb();
    for (const [slug, count] of Object.entries(databaseCounts)) {
      counts[slug] = count;
    }
  } catch (error) {
    logger.warn("Could not count database specimens; using curated files.", {
      reason: errorCode(error),
    });
  }

  return counts;
}

async function loadCraftDetail(slug: string): Promise<PublicCraftDetail | null> {
  try {
    const databaseCraft = await getPublicCraftDetail(slug);
    if (databaseCraft) {
      return databaseCraft;
    }
  } catch (error) {
    logger.warn("Could not read a craft from Postgres; using curated files.", {
      reason: errorCode(error),
      craft: slug,
    });
  }

  const crafts = await loadCraftData();
  const fallback = crafts.find((craft) => craft.slug === slug);
  return fallback ? publicCraftDetailFromJson(fallback) : null;
}

export async function getCraftPage(
  slug: string,
): Promise<{ craft: PublicCraftDetail; specimens: PublicSpecimen[] } | null> {
  const [craft, specimens] = await Promise.all([loadCraftDetail(slug), loadSpecimenManifests()]);

  if (!craft) {
    return null;
  }

  const manifestSpecimens = specimens
    .filter((specimen) => specimen.craftSlug === slug && specimen.status === "verified")
    .map(publicSpecimenFromManifest);
  let databaseSpecimens: PublicSpecimen[] = [];

  try {
    databaseSpecimens = await listVerifiedSpecimensForCraft(slug);
  } catch (error) {
    logger.warn("Could not read database specimens; falling back to curated files.", {
      reason: errorCode(error),
      craft: slug,
    });
  }

  return {
    craft,
    specimens: [
      ...databaseSpecimens,
      ...manifestSpecimens.filter(
        (manifest) => !databaseSpecimens.some((database) => database.id === manifest.id),
      ),
    ],
  };
}

export async function getSpecimenPage(
  slug: string,
  id: string,
): Promise<{ craft: PublicCraftDetail; specimen: PublicSpecimen } | null> {
  const page = await getCraftPage(slug);

  if (!page) {
    return null;
  }

  if (UUID_PATTERN.test(id)) {
    try {
      const databaseSpecimen = await getVerifiedSpecimen(slug, id);
      if (databaseSpecimen) {
        return { craft: page.craft, specimen: databaseSpecimen };
      }
    } catch (error) {
      logger.warn("Could not read a database specimen; falling back to curated files.", {
        reason: errorCode(error),
        craft: slug,
      });
    }
  }

  const specimen = page.specimens.find((item) => item.id === id);

  return specimen ? { craft: page.craft, specimen } : null;
}
