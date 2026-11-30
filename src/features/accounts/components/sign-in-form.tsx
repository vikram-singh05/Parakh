"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "../actions";
import { initialAuthFormState } from "../schema";

const inputClass =
  "mt-2 w-full border border-ink/25 bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat";

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, initialAuthFormState);

  return (
    <form action={formAction} noValidate className="mt-8 space-y-5">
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
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors.password)}
          aria-describedby={state.fieldErrors.password ? "password-error" : undefined}
          className={inputClass}
        />
        {state.fieldErrors.password ? (
          <p id="password-error" className="mt-1.5 text-sm text-madder">
            {state.fieldErrors.password}
          </p>
        ) : null}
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
        {pending ? "Signing in..." : "Sign in"}
      </button>

      <p className="text-sm text-ink/70">
        New here?{" "}
        <Link
          className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
          href="/sign-up"
        >
          Create an account
        </Link>
        .
      </p>
    </form>
  );
}
