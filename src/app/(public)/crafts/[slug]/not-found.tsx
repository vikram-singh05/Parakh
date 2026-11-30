import Link from "next/link";

export default function CraftNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold text-vat">Craft register</p>
      <h1 className="mt-3 font-serif text-4xl">That craft is not in the register.</h1>
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
        The address may be mistyped, or the craft may not have been added yet. The index lists every
        craft file in this build.
      </p>
      <Link
        href="/crafts"
        className="mt-6 inline-block border border-ink/30 px-5 py-3 text-sm font-semibold hover:border-vat hover:text-vat"
      >
        Open the craft register
      </Link>
    </div>
  );
}
