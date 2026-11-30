export default function CraftLoading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12" role="status" aria-live="polite">
      <span className="sr-only">Loading the craft page.</span>
      <div className="h-4 w-48 animate-pulse bg-ink/10" />
      <div className="mt-8 grid gap-8 border-b border-ink/15 pb-9 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="h-3 w-20 animate-pulse bg-ink/10" />
          <div className="mt-4 h-12 w-3/4 animate-pulse bg-ink/10" />
          <div className="mt-5 h-5 w-full animate-pulse bg-ink/10" />
          <div className="mt-2 h-5 w-2/3 animate-pulse bg-ink/10" />
        </div>
        <div className="grid gap-4 lg:col-span-4 lg:border-l lg:border-ink/15 lg:pl-6">
          <div className="h-4 w-28 animate-pulse bg-ink/10" />
          <div className="h-4 w-36 animate-pulse bg-ink/10" />
          <div className="h-4 w-32 animate-pulse bg-ink/10" />
        </div>
      </div>
      <div className="mt-9 grid gap-10 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="h-4 w-full animate-pulse bg-ink/10" />
          <div className="h-4 w-11/12 animate-pulse bg-ink/10" />
          <div className="h-4 w-4/5 animate-pulse bg-ink/10" />
        </div>
        <div className="h-56 border border-ink/15 lg:col-span-5" />
      </div>
    </div>
  );
}
