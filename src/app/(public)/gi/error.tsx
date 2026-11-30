"use client";

export default function GiError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold text-madder">GI register</p>
      <h1 className="mt-3 font-serif text-4xl">The register did not answer.</h1>
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
        The database query failed, so this page cannot say whether any records are published. The
        craft pages are still available. Try again, or check the database connection if the problem
        continues.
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
