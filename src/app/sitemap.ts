import type { MetadataRoute } from "next";
import { env } from "@/env";
import { listPublicCrafts, listVerifiedSpecimenParams } from "@/features/crafts/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const [crafts, specimenParams] = await Promise.all([
    listPublicCrafts(),
    listVerifiedSpecimenParams(),
  ]);

  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/crafts`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/gi`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    ...crafts.map((craft) => ({
      url: `${base}/crafts/${craft.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...specimenParams.map((specimen) => ({
      url: `${base}/crafts/${specimen.slug}/specimens/${specimen.id}`,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
