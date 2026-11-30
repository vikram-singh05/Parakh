"use client";

import { useState } from "react";

const labelClass = "block text-2xs font-semibold uppercase tracking-[0.16em] text-ink/65";

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-[1.15rem]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {open ? (
        <>
          <path d="M2.5 10S5.6 4.8 10 4.8 17.5 10 17.5 10 14.4 15.2 10 15.2 2.5 10 2.5 10Z" />
          <circle cx="10" cy="10" r="2.4" />
        </>
      ) : (
        <>
          <path d="M2.5 10S5.6 4.8 10 4.8 17.5 10 17.5 10 14.4 15.2 10 15.2 2.5 10 2.5 10Z" />
          <circle cx="10" cy="10" r="2.4" />
          <path d="m3.5 3.5 13 13" />
        </>
      )}
    </svg>
  );
}

export function PasswordField({
  id,
  name,
  autoComplete,
  error,
  hint,
}: {
  id: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Password
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className="field pr-12"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-full text-ink/45 transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <EyeIcon open={visible} />
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-madder">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-2xs text-ink/70">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export { labelClass };
