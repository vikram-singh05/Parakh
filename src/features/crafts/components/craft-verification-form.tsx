"use client";

import { useActionState } from "react";
import { setCraftVerificationAction } from "../actions";
import { initialCraftActionState } from "../schema";

type CraftVerificationFormProps = {
  craftId: string;
  status: "unverified" | "verified";
};

export function CraftVerificationForm({ craftId, status }: CraftVerificationFormProps) {
  const [state, formAction, pending] = useActionState(
    setCraftVerificationAction,
    initialCraftActionState,
  );
  const nextStatus = status === "verified" ? "unverified" : "verified";

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="craftId" value={craftId} />
      <input type="hidden" name="status" value={nextStatus} />
      <button
        type="submit"
        disabled={pending}
        className="border border-ink/25 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-vat hover:text-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving..." : status === "verified" ? "Mark unverified" : "Mark verified"}
      </button>
      {state.error ? (
        <span role="alert" className="text-xs text-madder">
          {state.error}
        </span>
      ) : null}
      {state.message ? (
        <span role="status" className="text-xs text-verdigris">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
