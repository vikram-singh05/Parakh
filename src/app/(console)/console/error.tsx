"use client";

export default function ConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-3xl py-10">
      <p className="text-sm font-semibold text-madder">Curator console</p>
      <h1 className="mt-3 font-serif text-4xl">The console did not load.</h1>
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
        The database read failed. No record was changed. Try again; if it fails twice, check the
        service logs.
      </p>
      {error.digest ? <p className="mt-4 text-sm text-ink/70">Reference {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 bg-vat px-5 py-3 text-sm font-semibold text-paper hover:bg-ink"
      >
        Try again
      </button>
    </div>
  );
}
