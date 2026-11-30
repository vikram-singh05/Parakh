export default function GiLoading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12" role="status" aria-live="polite">
      <span className="sr-only">Loading the GI register.</span>
      <div className="h-4 w-40 animate-pulse bg-ink/10" />
      <div className="mt-8 h-10 w-2/3 animate-pulse bg-ink/10" />
      <div className="mt-4 h-5 w-full animate-pulse bg-ink/10" />
      <div className="mt-2 h-5 w-1/2 animate-pulse bg-ink/10" />
      <div className="mt-8 grid gap-4 border-y border-ink/15 py-5 sm:grid-cols-3">
        <div className="h-11 animate-pulse bg-ink/10" />
        <div className="h-11 animate-pulse bg-ink/10" />
        <div className="h-11 w-24 animate-pulse bg-ink/10" />
      </div>
      <div className="mt-6 space-y-4">
        <div className="h-24 border border-ink/15" />
        <div className="h-24 border border-ink/15" />
        <div className="h-24 border border-ink/15" />
      </div>
    </div>
  );
}
