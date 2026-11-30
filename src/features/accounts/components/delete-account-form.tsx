"use client";

import { useActionState } from "react";
import { deleteAccountAction } from "../actions";
import { initialAuthFormState } from "../schema";

export function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState(deleteAccountAction, initialAuthFormState);

  return (
    <form action={formAction} noValidate className="mt-5 space-y-4">
      <div>
        <label
          htmlFor="confirmation"
          className="block text-2xs font-semibold uppercase tracking-[0.16em] text-ink/65"
        >
          Type DELETE to confirm
        </label>
        <input
          id="confirmation"
          name="confirmation"
          type="text"
          autoComplete="off"
          spellCheck={false}
          required
          aria-invalid={Boolean(state.fieldErrors.confirmation)}
          aria-describedby={
            state.fieldErrors.confirmation ? "confirmation-error" : "confirmation-hint"
          }
          className="field mt-2 border-madder/35 focus:border-madder"
        />
        {state.fieldErrors.confirmation ? (
          <p id="confirmation-error" className="mt-2 text-sm text-madder">
            {state.fieldErrors.confirmation}
          </p>
        ) : (
          <p id="confirmation-hint" className="mt-2 text-2xs text-ink/70">
            This removes your account and every inspection you have made.
          </p>
        )}
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-madder/30 bg-madder/5 px-4 py-3 text-sm leading-relaxed text-madder"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-madder px-5 text-sm font-semibold text-paper transition-colors hover:bg-ink disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Deleting..." : "Delete my data"}
      </button>
    </form>
  );
}
