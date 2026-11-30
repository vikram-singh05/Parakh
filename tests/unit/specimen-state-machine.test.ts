import { describe, expect, it } from "vitest";
import {
  transitionSpecimen,
  type SpecimenActor,
  type SpecimenSnapshot,
  type SpecimenTransition,
} from "@/features/specimens/state-machine";

type Case = {
  name: string;
  snapshot: SpecimenSnapshot;
  transition: SpecimenTransition;
  actor: SpecimenActor;
  expected:
    | { ok: true; status: "verified" | "retired"; verifiedBy: string | null }
    | { ok: false; code: "invalid_transition" | "forbidden" | "self_verification" };
};

const curator: SpecimenActor = { id: "curator-2", role: "curator" };
const admin: SpecimenActor = { id: "admin-1", role: "admin" };
const buyer: SpecimenActor = { id: "buyer-1", role: "buyer" };

const cases: Case[] = [
  {
    name: "a second curator verifies a draft",
    snapshot: { status: "draft", createdBy: "curator-1" },
    transition: "verify",
    actor: curator,
    expected: { ok: true, status: "verified", verifiedBy: "curator-2" },
  },
  {
    name: "an administrator verifies a draft",
    snapshot: { status: "draft", createdBy: "curator-1" },
    transition: "verify",
    actor: admin,
    expected: { ok: true, status: "verified", verifiedBy: "admin-1" },
  },
  {
    name: "the creator cannot verify their own draft",
    snapshot: { status: "draft", createdBy: "curator-2" },
    transition: "verify",
    actor: curator,
    expected: { ok: false, code: "self_verification" },
  },
  {
    name: "a buyer cannot verify",
    snapshot: { status: "draft", createdBy: "curator-1" },
    transition: "verify",
    actor: buyer,
    expected: { ok: false, code: "forbidden" },
  },
  {
    name: "a verified specimen cannot be verified again",
    snapshot: { status: "verified", createdBy: "curator-1" },
    transition: "verify",
    actor: admin,
    expected: { ok: false, code: "invalid_transition" },
  },
  {
    name: "a retired specimen cannot be verified",
    snapshot: { status: "retired", createdBy: "curator-1" },
    transition: "verify",
    actor: admin,
    expected: { ok: false, code: "invalid_transition" },
  },
  {
    name: "a curator retires a verified specimen",
    snapshot: { status: "verified", createdBy: "curator-1" },
    transition: "retire",
    actor: curator,
    expected: { ok: true, status: "retired", verifiedBy: null },
  },
  {
    name: "the original curator can retire a specimen someone else verified",
    snapshot: { status: "verified", createdBy: "curator-2" },
    transition: "retire",
    actor: curator,
    expected: { ok: true, status: "retired", verifiedBy: null },
  },
  {
    name: "a draft cannot be retired",
    snapshot: { status: "draft", createdBy: "curator-1" },
    transition: "retire",
    actor: curator,
    expected: { ok: false, code: "invalid_transition" },
  },
  {
    name: "a retired specimen cannot be retired again",
    snapshot: { status: "retired", createdBy: "curator-1" },
    transition: "retire",
    actor: admin,
    expected: { ok: false, code: "invalid_transition" },
  },
  {
    name: "a buyer cannot retire",
    snapshot: { status: "verified", createdBy: "curator-1" },
    transition: "retire",
    actor: buyer,
    expected: { ok: false, code: "forbidden" },
  },
];

describe("transitionSpecimen", () => {
  const now = new Date("2026-11-15T08:30:00.000Z");

  for (const testCase of cases) {
    it(testCase.name, () => {
      const result = transitionSpecimen(
        testCase.snapshot,
        testCase.transition,
        testCase.actor,
        now,
      );

      if (testCase.expected.ok) {
        expect(result).toMatchObject(testCase.expected);
        if (result.ok) {
          expect(result.verifiedAt).toEqual(testCase.expected.status === "verified" ? now : null);
        }
      } else {
        expect(result).toMatchObject(testCase.expected);
      }
    });
  }
});
