import Link from "next/link";
import { PublicFooter } from "@/features/site/components/public-footer";
import { PublicHeader } from "@/features/site/components/public-header";

export default function RootNotFound() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-vat focus:px-4 focus:py-3 focus:text-paper"
      >
        Skip to content
      </a>
      <PublicHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <p className="text-sm font-semibold text-vat">Parakh</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight">That page is not here.</h1>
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
      </main>
      <PublicFooter />
    </>
  );
}
