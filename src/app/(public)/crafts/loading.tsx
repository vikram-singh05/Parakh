export default function CraftsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12" role="status" aria-live="polite">
      <span className="sr-only">Loading the craft register.</span>
      <div className="h-4 w-28 animate-pulse bg-ink/10" />
      <div className="mt-7 h-10 w-2/3 animate-pulse bg-ink/10" />
      <div className="mt-5 h-5 w-full animate-pulse bg-ink/10" />
      <div className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
        <div className="h-20" />
        <div className="h-20" />
        <div className="h-20" />
      </div>
    </div>
  );
}
