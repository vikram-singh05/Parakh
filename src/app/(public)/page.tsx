import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CraftRegister } from "@/features/crafts/components/craft-register";
import { WeaveLoupe } from "@/features/crafts/components/weave-loupe";
import { getVerifiedSpecimenCounts, listPublicCrafts } from "@/features/crafts/queries";
import { landingPhotograph } from "@/features/crafts/reference-photograph";

const captureOrder = ["overall", "macro", "reverse", "border", "label"] as const;

const angleTone: Record<(typeof captureOrder)[number], string> = {
  overall: "from-[#e8d9bd] to-[#d8c19a]",
  macro: "from-[#ccd1f2] to-[#aeb7e6]",
  reverse: "from-[#e6c6bc] to-[#d2a699]",
  border: "from-[#c2dacf] to-[#a2c3b3]",
  label: "from-[#e8d8b4] to-[#d2bc8a]",
};

function ArrowIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h9" />
      <path d="m8.5 4.5 3.5 3.5-3.5 3.5" />
    </svg>
  );
}

function CameraIcon() {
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
      <path d="M3 6.5h2.3l1.1-1.7h7.2l1.1 1.7H17v8.2H3z" />
      <circle cx="10" cy="10.5" r="2.6" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="6" height="6" rx="1.4" />
      <rect x="11" y="3" width="6" height="6" rx="1.4" />
      <rect x="3" y="11" width="6" height="6" rx="1.4" />
      <rect x="11" y="11" width="6" height="6" rx="1.4" />
    </svg>
  );
}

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

export const revalidate = 60;

export default async function Home() {
  const t = await getTranslations("Home");
  const register = await getTranslations("CraftRegister");
  const [crafts, verifiedCounts] = await Promise.all([
    listPublicCrafts(),
    getVerifiedSpecimenCounts(),
  ]);
  const verifiedTotal = Object.values(verifiedCounts).reduce((total, count) => total + count, 0);
  const publishedGiTotal = crafts.filter(
    (craft) =>
      craft.gi?.isPublished &&
      craft.gi.verificationStatus === "verified" &&
      craft.gi.sourceUrl &&
      craft.gi.verifiedAt,
  ).length;
  const corpusNote =
    verifiedTotal === 0 && publishedGiTotal === 0
      ? t("corpusEmpty")
      : t("corpusCount", { verified: verifiedTotal, gi: publishedGiTotal });
  const canSay = t.raw("can") as string[];
  const cannotSay = t.raw("cannot") as string[];

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[34rem]">
        <div className="absolute -right-32 -top-40 size-[36rem] rounded-full bg-[radial-gradient(circle,rgba(226,201,163,0.5),transparent_66%)] dark:opacity-20" />
        <div className="absolute -left-40 top-16 size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(190,200,235,0.35),transparent_66%)] dark:opacity-20" />
        <svg
          viewBox="0 0 900 600"
          className="absolute -right-24 top-24 hidden h-[28rem] w-[38rem] text-ink/[0.05] lg:block"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
        >
          <path d="M40 520C220 520 240 120 450 120s260 300 420 300" />
          <path d="M40 560C240 560 260 170 470 170s250 290 390 290" />
        </svg>
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid gap-12 pb-14 pt-10 sm:pt-14 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-14 lg:pb-20 lg:pt-16">
          <div>
            <p className="eyebrow">
              <span aria-hidden="true" className="size-2 rounded-full bg-madder" />
              {t("eyebrow")}
            </p>
            <h1 className="mt-6 max-w-[13ch] font-serif text-display">
              {t.rich("title", {
                em: (chunks) => <em className="font-normal italic text-vat">{chunks}</em>,
              })}
            </h1>
            <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-ink/75">{t("intro")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/inspect" className="btn btn-primary">
                <CameraIcon />
                {t("start")}
                <ArrowIcon />
              </Link>
              <Link href="/crafts" className="btn btn-outline">
                <GridIcon />
                {t("browse")}
              </Link>
            </div>
            <p className="mt-6 flex max-w-md items-start gap-2.5 text-sm leading-relaxed text-ink/65">
              <span className="mt-px text-verdigris">
                <ShieldIcon />
              </span>
              {t("guestNote")}
            </p>
          </div>

          <div className="lg:pl-2">
            <WeaveLoupe photograph={landingPhotograph} />
          </div>
        </section>

        <section id="how-it-works" className="border-t border-ink/10 py-14">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <h2 className="max-w-[16ch] font-serif text-3xl tracking-tight sm:text-4xl">
              {t("howTitle")}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-ink/70">{t("howBody")}</p>
          </div>

          <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {captureOrder.map((angle, index) => (
              <li
                key={angle}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-surface/80 p-5 shadow-[0_20px_45px_-45px_rgba(22,32,46,0.7)] transition duration-200 hover:-translate-y-0.5 hover:border-vat/30 hover:shadow-[0_24px_50px_-38px_rgba(22,32,46,0.5)]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-7 items-center justify-center rounded-full bg-paper-deep text-2xs font-semibold tabular-nums text-ink/70">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="font-serif text-xl leading-none">{t(`views.${angle}.title`)}</p>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink/65">
                  {t(`views.${angle}.note`)}
                </p>
                <div
                  aria-hidden="true"
                  className={`relative mt-5 h-12 overflow-hidden rounded-xl bg-gradient-to-br dark:opacity-80 ${angleTone[angle]}`}
                >
                  <span
                    className="absolute inset-0 opacity-50"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg, rgba(255,255,255,0.55) 0 2px, transparent 2px 9px)",
                    }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center font-serif text-2xl italic text-ink/25">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-ink/10 py-14">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
                {t("registerTitle")}
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-ink/70">
                {t("registerBody")}
              </p>
            </div>
            <Link href="/crafts" className="btn btn-outline btn-sm">
              {t("openIndex")}
              <ArrowIcon className="size-3.5" />
            </Link>
          </div>
          <div className="mt-8">
            <CraftRegister
              crafts={crafts}
              verifiedCounts={verifiedCounts}
              labels={{
                empty: register("empty"),
                craft: register("craft"),
                place: register("place"),
                giRecord: register("giRecord"),
                verifiedPieces: register("verifiedPieces"),
                published: register("published"),
                notPublished: register("notPublished"),
                verifiedNote: register("verifiedNote"),
              }}
            />
          </div>
        </section>

        <section id="limits" className="grid gap-4 border-t border-ink/10 py-14 md:grid-cols-2">
          <div className="rounded-3xl border border-verdigris/25 bg-verdigris/[0.06] p-6 sm:p-8">
            <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight">
              <span className="flex size-7 items-center justify-center rounded-full bg-verdigris/12 text-verdigris">
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
              </span>
              {t("canTitle")}
            </h2>
            <ul className="mt-5 space-y-3 text-base leading-relaxed text-ink/75">
              {canSay.map((item) => (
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

          <div className="rounded-3xl border border-weld/25 bg-weld/[0.06] p-6 sm:p-8">
            <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight">
              <span className="flex size-7 items-center justify-center rounded-full bg-weld/12 text-weld">
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                >
                  <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
                </svg>
              </span>
              {t("cannotTitle")}
            </h2>
            <ul className="mt-5 space-y-3 text-base leading-relaxed text-ink/75">
              {cannotSay.map((item) => (
                <li key={item} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 size-1.5 shrink-0 rounded-full bg-weld"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-ink/65">
              {t("certificateNote")}
            </p>
          </div>
        </section>

        <section className="pb-16">
          <div className="relative overflow-hidden rounded-[2rem] border border-cream/10 bg-night px-6 py-10 text-cream sm:px-10 sm:py-12">
            <Image
              src="/images/banarasi-detail.webp"
              alt=""
              fill
              sizes="(min-width: 1024px) 72rem, 100vw"
              className="object-cover object-center opacity-30"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-night via-night/90 to-night/40"
            />
            <div className="relative grid gap-6 lg:grid-cols-12 lg:gap-10">
              <h2 className="font-serif text-3xl leading-tight tracking-tight lg:col-span-5">
                {t("creditTitle")}
              </h2>
              <div className="lg:col-span-7">
                <p className="max-w-[58ch] text-base leading-relaxed text-cream/80">
                  {t("creditBody")}
                </p>
                <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-cream/60">
                  {corpusNote}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
