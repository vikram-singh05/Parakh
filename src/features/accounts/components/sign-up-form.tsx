"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction } from "../actions";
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

export function SignUpForm({ next }: { next?: string | null }) {
  const [state, formAction, pending] = useActionState(signUpAction, initialAuthFormState);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />

      <div>
        <label htmlFor="name" className={labelClass}>
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          aria-invalid={Boolean(state.fieldErrors.name)}
          aria-describedby={state.fieldErrors.name ? "name-error" : undefined}
          className="field mt-2"
        />
        {state.fieldErrors.name ? (
          <p id="name-error" className="mt-2 text-sm text-madder">
            {state.fieldErrors.name}
          </p>
        ) : null}
      </div>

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
        autoComplete="new-password"
        error={state.fieldErrors.password}
        hint="At least 8 characters."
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
        {pending ? "Creating account..." : "Create account"}
        {pending ? null : <ArrowIcon />}
      </button>

      <p className="border-t border-ink/10 pt-5 text-center text-sm text-ink/65">
        Already have an account?{" "}
        <Link
          className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:text-vat"
          href="/sign-in"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
