import type { Role } from "@/server/auth/roles";

export const SPECIMEN_STATUSES = ["draft", "verified", "retired"] as const;
export type SpecimenStatus = (typeof SPECIMEN_STATUSES)[number];

export type SpecimenSnapshot = {
  status: SpecimenStatus;
  createdBy: string | null;
};

export type SpecimenActor = {
  id: string;
  role: Role;
};

export type SpecimenTransition = "verify" | "retire";

export type SpecimenTransitionResult =
  | {
      ok: true;
      status: SpecimenStatus;
      verifiedBy: string | null;
      verifiedAt: Date | null;
    }
  | {
      ok: false;
      code: "invalid_transition" | "forbidden" | "self_verification";
      message: string;
    };

function isReviewer(actor: SpecimenActor): boolean {
  return actor.role === "curator" || actor.role === "admin";
}

/**
 * One place defines the lifecycle: draft -> verified -> retired. Verification
 * is a four-eyes action, so the creator can never supply the second pair.
 */
export function transitionSpecimen(
  snapshot: SpecimenSnapshot,
  transition: SpecimenTransition,
  actor: SpecimenActor,
  now: Date = new Date(),
): SpecimenTransitionResult {
  if (!isReviewer(actor)) {
    return {
      ok: false,
      code: "forbidden",
      message: "Only a curator or administrator can change a specimen status.",
    };
  }

  if (transition === "verify") {
    if (snapshot.status !== "draft") {
      return {
        ok: false,
        code: "invalid_transition",
        message: "Only a draft specimen can be verified.",
      };
    }

    if (snapshot.createdBy === actor.id) {
      return {
        ok: false,
        code: "self_verification",
        message: "A specimen must be verified by someone other than its creator.",
      };
    }

    return {
      ok: true,
      status: "verified",
      verifiedBy: actor.id,
      verifiedAt: now,
    };
  }

  if (snapshot.status !== "verified") {
    return {
      ok: false,
      code: "invalid_transition",
      message: "Only a verified specimen can be retired.",
    };
  }

  return {
    ok: true,
    status: "retired",
    verifiedBy: null,
    verifiedAt: null,
  };
}
