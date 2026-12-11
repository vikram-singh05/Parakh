import { NextResponse } from "next/server";
import { requireInspectionOwner } from "@/features/inspections/access";
import { analyseInspection } from "@/features/inspections/pipeline";
import { inspectionIdSchema } from "@/features/inspections/schema";
import { errorCode, logger } from "@/server/logger";
import { consumeRateLimit } from "@/server/rate-limit";
import { getIpHash } from "@/server/request-ip";
import { allowedOrigin, jsonError, unexpectedApiError } from "@/server/http";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!allowedOrigin(request)) {
    return jsonError(403, "CROSS_ORIGIN", "Analysis must start from this application.");
  }

  const { id } = await context.params;
  const parsed = inspectionIdSchema.safeParse(id);

  if (!parsed.success) {
    return jsonError(404, "NOT_FOUND", "That inspection does not exist.");
  }

  try {
    const owner = await requireInspectionOwner(parsed.data);
    if (!owner) {
      return jsonError(404, "NOT_FOUND", "That inspection does not exist.");
    }

    const ipHash = await getIpHash(request);
    const actorKey = owner.row.userId ?? owner.row.guestTokenHash ?? ipHash;

    try {
      const limits = await Promise.all([
        consumeRateLimit({
          scope: "analysis-inspection",
          identifier: parsed.data,
          limit: 3,
          windowSeconds: 10 * 60,
        }),
        consumeRateLimit({
          scope: "analysis-actor",
          identifier: actorKey,
          limit: 10,
          windowSeconds: 60 * 60,
        }),
        consumeRateLimit({
          scope: "analysis-ip",
          identifier: ipHash,
          limit: 30,
          windowSeconds: 60 * 60,
        }),
      ]);
      const blocked = limits.find((limit) => !limit.allowed);

      if (blocked) {
        return jsonError(
          429,
          "RATE_LIMITED",
          "Too many analysis attempts. Wait before trying again.",
          { "Retry-After": String(blocked.retryAfterSeconds) },
        );
      }
    } catch (error) {
      logger.warn("Analysis rate limit unavailable.", { reason: errorCode(error) });
    }

    const result = await analyseInspection(parsed.data);

    if (result.ok) {
      return NextResponse.json({ status: "complete", visionModel: result.visionModel });
    }

    const status =
      result.code === "NOT_FOUND"
        ? 404
        : result.code === "COMPLETE"
          ? 200
          : result.code === "ALREADY_RUNNING"
            ? 409
            : 502;

    return NextResponse.json(
      {
        error: {
          code: result.code,
          message: result.message,
          reference: result.reference,
        },
      },
      { status },
    );
  } catch (error) {
    return unexpectedApiError(
      error,
      { route: "inspection.analyse", inspection: parsed.data },
      "The analysis could not finish.",
    );
  }
}
