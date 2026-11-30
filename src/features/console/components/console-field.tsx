import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

export const consoleInputClass =
  "mt-2 w-full border border-ink/25 bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat";

export const consoleTextareaClass = `${consoleInputClass} min-h-28 leading-relaxed`;

type Props = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

export function ConsoleField({ id, label, hint, error, children }: Props) {
  const describedBy = [hint && !error ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
      })
    : children;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {control}
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1 text-xs leading-relaxed text-ink/70">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-madder">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormMessage({ error, message }: { error: string | null; message: string | null }) {
  if (!error && !message) {
    return null;
  }

  return (
    <p
      role={error ? "alert" : "status"}
      className={`border-l-2 pl-3 text-sm leading-relaxed ${
        error ? "border-madder text-madder" : "border-verdigris text-verdigris"
      }`}
    >
      {error ?? message}
    </p>
  );
}
