"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { transitionSpecimenAction } from "../actions";
import { initialFormState } from "@/features/console/form-state";
import { FormMessage } from "@/features/console/components/console-field";

type Props = {
  specimenId: string;
  status: "draft" | "verified" | "retired";
  imageCount: number;
  isCreator: boolean;
};

export function SpecimenTransitionForm({ specimenId, status, imageCount, isCreator }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(transitionSpecimenAction, initialFormState);
  const transition = status === "draft" ? "verify" : status === "verified" ? "retire" : null;
  const blockedReason =
    status === "draft"
      ? isCreator
        ? "You created this specimen. A second curator or an administrator must verify it."
        : imageCount === 0
          ? "Upload at least one reference image before verification."
          : null
      : null;

  useEffect(() => {
    if (state.message) {
      router.refresh();
    }
  }, [state.message, router]);

  if (!transition) {
    return (
      <p className="mt-4 border-l-2 border-ink/20 pl-3 text-sm leading-relaxed text-ink/65">
        This record is retired. Its audit history remains available.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="specimenId" value={specimenId} />
      <input type="hidden" name="transition" value={transition} />
      <FormMessage error={state.error} message={state.message} />
      {blockedReason ? (
        <p className="mt-3 border-l-2 border-weld pl-3 text-sm leading-relaxed text-ink/70">
          {blockedReason}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending || Boolean(blockedReason)}
        className={`mt-3 px-4 py-2.5 text-sm font-semibold text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-not-allowed disabled:opacity-50 ${
          transition === "retire" ? "bg-weld hover:bg-ink" : "bg-verdigris hover:bg-ink"
        }`}
      >
        {pending ? "Saving..." : transition === "retire" ? "Retire specimen" : "Verify specimen"}
      </button>
      <p className="mt-3 max-w-[62ch] text-xs leading-relaxed text-ink/70">
        {transition === "retire"
          ? "Retiring removes the piece from public reference pages. The database row and its audit history stay."
          : "Verification records who checked it and when. The action, the status change and the audit row commit together."}
      </p>
    </form>
  );
}
