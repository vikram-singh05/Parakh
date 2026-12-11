import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "@/features/site/components/brand-mark";
import { ThemeToggle } from "@/features/site/components/theme-toggle";
import { getSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // A signed-in visitor has nothing to do on the sign-in or sign-up form.
  if (await getSession()) {
    redirect("/account");
  }

  return (
    <main className="grid min-h-screen bg-paper text-ink lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden overflow-hidden bg-night lg:block">
        <Image
          src="/images/banarasi-detail.webp"
          alt=""
          fill
          priority
          sizes="46vw"
          className="object-cover opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(160deg,rgba(22,32,46,0.9),rgba(22,32,46,0.72)_45%,rgba(64,80,196,0.5))]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 size-[26rem] rounded-full bg-[radial-gradient(circle,rgba(226,201,163,0.28),transparent_65%)]"
        />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
          <Link
            href="/"
            className="flex w-fit items-center gap-2.5 text-cream transition-colors hover:text-cream/80"
          >
            <BrandMark className="size-7" />
            <span className="font-serif text-2xl leading-none tracking-tight">Parakh</span>
          </Link>

          <div className="max-w-md">
            <p className="text-2xs uppercase tracking-[0.22em] text-cream/70">
              Inspection notes for Indian handicrafts
            </p>
            <p className="mt-5 font-serif text-[2rem] leading-[1.12] tracking-tight text-cream">
              The photograph shows the weave. It cannot show the workshop.
            </p>
            <ul className="mt-8 space-y-3 border-t border-cream/15 pt-6 text-sm leading-relaxed text-cream/70">
              <li className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-cream/50"
                />
                Private photographs, kept with your account.
              </li>
              <li className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-cream/50"
                />
                Reports you can reopen on another device.
              </li>
              <li className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-cream/50"
                />
                A larger daily allowance than a guest.
              </li>
            </ul>
          </div>

          <p className="text-2xs text-cream/70">
            A comparison of visible features. Not a certificate or a valuation.
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-ink lg:hidden">
            <BrandMark className="size-6" />
            <span className="font-serif text-xl leading-none tracking-tight">Parakh</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-ink/12 bg-surface/60 px-3.5 py-2 text-2xs font-medium text-ink/70 transition-colors hover:border-vat/40 hover:text-vat"
            >
              <svg
                viewBox="0 0 16 16"
                aria-hidden="true"
                className="size-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 8H4" />
                <path d="M7.5 4.5 4 8l3.5 3.5" />
              </svg>
              Back to Parakh
            </Link>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-10">
          {children}
        </div>

        <p className="text-center text-2xs text-ink/65">
          Photographs are used for the comparison only.{" "}
          <Link href="/privacy" className="link-underline">
            Privacy
          </Link>
        </p>
      </div>
    </main>
  );
}
