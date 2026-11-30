import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CaptureFlow } from "@/features/inspections/components/capture-flow";

export const metadata: Metadata = {
  title: "Inspect a craft",
  description:
    "Photograph the overall form, macro detail, reverse, border and label, then compare the visible features with verified reference pieces.",
};

export default async function InspectPage() {
  const t = await getTranslations("Inspect");
  const before = t.raw("before") as string[];
  const can = t.raw("can") as string[];
  const cannot = t.raw("cannot") as string[];

  return (
    <article className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="text-sm text-ink/65">
        <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{t("breadcrumb")}</span>
      </nav>

      <header className="mt-7 grid gap-8 border-b border-ink/15 pb-9 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="text-sm font-semibold text-vat">{t("eyebrow")}</p>
          <h1 className="mt-3 max-w-[18ch] font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-ink/75">{t("intro")}</p>
        </div>
        <div className="lg:col-span-4 lg:border-l lg:border-ink/15 lg:pl-6">
          <h2 className="font-serif text-xl">{t("beforeTitle")}</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/70">
            {before.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-4 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
            {t("guestNote")}
          </p>
        </div>
      </header>

      <div className="mt-8">
        <CaptureFlow />
      </div>

      <section className="mt-10 grid gap-6 border-t border-ink/15 pt-8 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl">{t("canTitle")}</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/70">
            {can.map((item) => (
              <li key={item} className="border-l border-verdigris pl-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-2xl">{t("cannotTitle")}</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/70">
            {cannot.map((item) => (
              <li key={item} className="border-l border-weld pl-3">
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-ink/65">{t("certificateNote")}</p>
        </div>
      </section>
    </article>
  );
}
