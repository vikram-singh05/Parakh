"use client";

import { useActionState } from "react";
import { deleteAccountAction } from "../actions";
import { initialAuthFormState } from "../schema";

export function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState(deleteAccountAction, initialAuthFormState);

  return (
    <form action={formAction} noValidate className="mt-4 space-y-4">
      <div>
        <label htmlFor="confirmation" className="block text-sm font-semibold">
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
          className="mt-2 w-full border border-ink/25 bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-madder focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-madder"
        />
        {state.fieldErrors.confirmation ? (
          <p id="confirmation-error" className="mt-1.5 text-sm text-madder">
            {state.fieldErrors.confirmation}
          </p>
        ) : (
          <p id="confirmation-hint" className="mt-1.5 text-sm text-ink/70">
            This removes your account and every inspection you have made.
          </p>
        )}
      </div>

      {state.error ? (
        <p
          role="alert"
          className="border-l-2 border-madder pl-3 text-sm leading-relaxed text-madder"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="bg-madder px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-madder disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Deleting..." : "Delete my data"}
      </button>
    </form>
  );
}
