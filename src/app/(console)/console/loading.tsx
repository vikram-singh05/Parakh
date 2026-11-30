export default function ConsoleLoading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading the curator console.</span>
      <div className="h-3 w-48 animate-pulse bg-ink/10" />
      <div className="mt-4 h-12 w-2/3 animate-pulse bg-ink/10" />
      <div className="mt-8 grid gap-5 sm:grid-cols-4">
        <div className="h-20 border border-ink/15" />
        <div className="h-20 border border-ink/15" />
        <div className="h-20 border border-ink/15" />
        <div className="h-20 border border-ink/15" />
      </div>
      <div className="mt-8 h-64 border border-ink/15" />
    </div>
  );
}
