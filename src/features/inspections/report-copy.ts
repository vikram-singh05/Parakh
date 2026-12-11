import "server-only";
import { getTranslations } from "next-intl/server";
import type { ReportBand } from "./report-types";

export async function getReportLocaleCopy(band: ReportBand | null): Promise<{
  nextSteps: string[];
  limits: string[];
}> {
  const t = await getTranslations("Report");

  return {
    nextSteps: band ? (t.raw(`nextStepsList.${band}`) as string[]) : [],
    limits: t.raw("limitsList") as string[],
  };
}
