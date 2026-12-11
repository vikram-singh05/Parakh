"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "../actions";
import { initialAuthFormState } from "../schema";
import { labelClass, PasswordField } from "./form-fields";

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h9" />
      <path d="m8.5 4.5 3.5 3.5-3.5 3.5" />
    </svg>
  );
}

export function SignInForm({ next }: { next?: string | null }) {
  const [state, formAction, pending] = useActionState(signInAction, initialAuthFormState);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />

      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(state.fieldErrors.email)}
          aria-describedby={state.fieldErrors.email ? "email-error" : undefined}
          className="field mt-2"
        />
        {state.fieldErrors.email ? (
          <p id="email-error" className="mt-2 text-sm text-madder">
            {state.fieldErrors.email}
          </p>
        ) : null}
      </div>

      <PasswordField
        id="password"
        name="password"
        autoComplete="current-password"
        error={state.fieldErrors.password}
      />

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
        className="btn btn-primary w-full disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Signing in..." : "Sign in"}
        {pending ? null : <ArrowIcon />}
      </button>

      <p className="border-t border-ink/10 pt-5 text-center text-sm text-ink/65">
        New here?{" "}
        <Link
          className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:text-vat"
          href="/sign-up"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
