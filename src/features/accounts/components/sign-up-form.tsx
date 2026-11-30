"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction } from "../actions";
import { initialAuthFormState } from "../schema";

const inputClass =
  "mt-2 w-full border border-ink/25 bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialAuthFormState);

  return (
    <form action={formAction} noValidate className="mt-8 space-y-5">
      <div>
        <label htmlFor="name" className="block text-sm font-semibold">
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
          className={inputClass}
        />
        {state.fieldErrors.name ? (
          <p id="name-error" className="mt-1.5 text-sm text-madder">
            {state.fieldErrors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-semibold">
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
          className={inputClass}
        />
        {state.fieldErrors.email ? (
          <p id="email-error" className="mt-1.5 text-sm text-madder">
            {state.fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.fieldErrors.password)}
          aria-describedby={state.fieldErrors.password ? "password-error" : "password-hint"}
          className={inputClass}
        />
        {state.fieldErrors.password ? (
          <p id="password-error" className="mt-1.5 text-sm text-madder">
            {state.fieldErrors.password}
          </p>
        ) : (
          <p id="password-hint" className="mt-1.5 text-sm text-ink/70">
            At least 8 characters.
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
        className="w-full bg-vat px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>

      <p className="text-sm text-ink/70">
        Already have an account?{" "}
        <Link
          className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
          href="/sign-in"
        >
          Sign in
        </Link>
        .
      </p>
    </form>
  );
}
