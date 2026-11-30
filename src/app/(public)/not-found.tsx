import Link from "next/link";

export default function PublicNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold text-vat">Parakh</p>
      <h1 className="mt-3 font-serif text-4xl">That page is not here.</h1>
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
        The address may be mistyped, or the page may have moved. The craft register and the GI
        directory are the two public indexes.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/crafts"
          className="border border-ink/30 px-5 py-3 text-sm font-semibold hover:border-vat hover:text-vat"
        >
          Open the craft register
        </Link>
        <Link
          href="/gi"
          className="border border-ink/30 px-5 py-3 text-sm font-semibold hover:border-vat hover:text-vat"
        >
          Open the GI register
        </Link>
      </div>
    </div>
  );
}
