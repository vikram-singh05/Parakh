export default function InspectionsLoading() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-12" role="status" aria-live="polite">
      <span className="sr-only">Loading your inspections.</span>
      <div className="h-4 w-32 animate-pulse bg-ink/10" />
      <div className="mt-7 h-10 w-64 animate-pulse bg-ink/10" />
      <div className="mt-6 space-y-4">
        <div className="h-20 border border-ink/15" />
        <div className="h-20 border border-ink/15" />
        <div className="h-20 border border-ink/15" />
      </div>
    </div>
  );
}
