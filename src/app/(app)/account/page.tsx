import type { Metadata } from "next";
import Link from "next/link";
import { getAccountOverview } from "@/features/accounts/queries";
import { DeleteAccountForm } from "@/features/accounts/components/delete-account-form";
import { SignOutForm } from "@/features/accounts/components/sign-out-form";
import { BrandMark } from "@/features/site/components/brand-mark";
import { ThemeToggle } from "@/features/site/components/theme-toggle";

export const metadata: Metadata = {
  title: "Your account",
};

export default async function AccountPage() {
  const account = await getAccountOverview();

  return (
    <main className="min-h-screen bg-paper px-5 py-8 text-ink sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-full transition-colors hover:text-vat"
          >
            <BrandMark className="size-7" />
            <span className="font-serif text-2xl leading-none tracking-tight">Parakh</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/inspections" className="btn btn-outline btn-sm">
              Your inspections
            </Link>
          </div>
        </div>

        <header className="mt-10 flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="eyebrow">
              <span aria-hidden="true" className="size-2 rounded-full bg-verdigris" />
              Account
            </p>
            <h1 className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
              Your account
            </h1>
            <p className="mt-2 text-base text-ink/65">{account.email}</p>
          </div>
          <SignOutForm />
        </header>

        <dl className="card-surface mt-8 grid gap-x-8 gap-y-4 p-6 sm:grid-cols-[9rem_1fr] sm:p-7">
          <dt className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/65">Name</dt>
          <dd className="text-base text-ink/80">{account.name}</dd>
          <dt className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/65">Role</dt>
          <dd className="text-base capitalize text-ink/80">
            {account.role}
            {account.role === "curator" || account.role === "admin" ? (
              <Link
                href="/console"
                className="ml-3 text-sm normal-case underline decoration-ink/25 underline-offset-4 hover:text-vat"
              >
                Open the curator console
              </Link>
            ) : null}
          </dd>
        </dl>

        <section className="mt-4 rounded-3xl border border-madder/25 bg-surface/70 p-6 sm:p-7">
          <h2 className="font-serif text-2xl tracking-tight">Delete my data</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/70">
            This removes your account, your inspections and the photos stored for those inspections.
            It cannot be undone.
          </p>
          <DeleteAccountForm />
        </section>
      </div>
    </main>
  );
}
