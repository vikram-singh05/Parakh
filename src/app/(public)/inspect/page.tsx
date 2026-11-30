import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CaptureFlow } from "@/features/inspections/components/capture-flow";

export const metadata: Metadata = {
  title: "Inspect a craft",
  description:
    "Photograph the overall form, macro detail, reverse, border and label, then compare the visible features with verified reference pieces.",
};

function ShieldIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 2.8 4.5 5v4.4c0 3.4 2.2 6.2 5.5 7.8 3.3-1.6 5.5-4.4 5.5-7.8V5z" />
      <path d="m7.5 9.9 1.8 1.8 3.4-3.6" />
    </svg>
  );
}

export default async function InspectPage() {
  const t = await getTranslations("Inspect");
  const before = t.raw("before") as string[];
  const can = t.raw("can") as string[];
  const cannot = t.raw("cannot") as string[];

  return (
    <article className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="text-sm text-ink/70">
        <Link href="/" className="link-underline">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{t("breadcrumb")}</span>
      </nav>

      <header className="mt-7 grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p className="eyebrow">
            <span aria-hidden="true" className="size-2 rounded-full bg-vat" />
            {t("eyebrow")}
          </p>
          <h1 className="mt-5 max-w-[17ch] font-serif text-4xl leading-[1.03] tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-[58ch] text-lg leading-relaxed text-ink/75">{t("intro")}</p>
          <p className="mt-5 flex max-w-md items-start gap-2.5 text-sm leading-relaxed text-ink/65">
            <span className="mt-px text-verdigris">
              <ShieldIcon />
            </span>
            {t("guestNote")}
          </p>
        </div>

        <aside className="card-surface h-fit p-6 sm:p-7 lg:col-span-5">
          <h2 className="font-serif text-xl tracking-tight">{t("beforeTitle")}</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/70">
            {before.map((item, index) => (
              <li key={item} className="flex gap-3">
                <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-paper-deep text-[0.7rem] font-semibold tabular-nums text-ink/65">
                  {index + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>
      </header>

      <div className="mt-9">
        <CaptureFlow />
      </div>

      <section className="mt-12 grid gap-4 border-t border-ink/10 pt-10 md:grid-cols-2">
        <div className="rounded-3xl border border-verdigris/25 bg-verdigris/[0.06] p-6">
          <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight">
            <span aria-hidden="true" className="size-2 rounded-full bg-verdigris" />
            {t("canTitle")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink/75">
            {can.map((item) => (
              <li key={item} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2.5 size-1.5 shrink-0 rounded-full bg-verdigris"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-weld/25 bg-weld/[0.06] p-6">
          <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight">
            <span aria-hidden="true" className="size-2 rounded-full bg-weld" />
            {t("cannotTitle")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink/75">
            {cannot.map((item) => (
              <li key={item} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2.5 size-1.5 shrink-0 rounded-full bg-weld"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-ink/65">{t("certificateNote")}</p>
        </div>
      </section>
    </article>
  );
}
