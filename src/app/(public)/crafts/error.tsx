"use client";

export default function CraftsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold text-madder">Craft register</p>
      <h1 className="mt-3 font-serif text-4xl">The register did not load.</h1>
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
        The craft records could not be read. The GI register and the rest of the site are still
        available.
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
