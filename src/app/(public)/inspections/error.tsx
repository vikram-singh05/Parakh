"use client";

export default function InspectionsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold text-madder">Your inspections</p>
      <h1 className="mt-3 font-serif text-4xl">The list did not load.</h1>
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
        The report index could not be read. Your account and stored reports are unchanged. Try
        again; if the problem continues, check the database connection.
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
