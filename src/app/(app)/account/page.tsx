import type { Metadata } from "next";
import Link from "next/link";
import { getAccountOverview } from "@/features/accounts/queries";
import { DeleteAccountForm } from "@/features/accounts/components/delete-account-form";
import { SignOutForm } from "@/features/accounts/components/sign-out-form";

export const metadata: Metadata = {
  title: "Your account",
};

export default async function AccountPage() {
  const account = await getAccountOverview();

  return (
    <main className="min-h-screen bg-paper px-6 py-10 text-ink sm:px-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm font-semibold text-ink transition-colors hover:text-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vat"
        >
          Parakh
        </Link>

        <div className="mt-12 flex flex-wrap items-start justify-between gap-6 border-b border-ink/15 pb-6">
          <div>
            <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
              Your account
            </h1>
            <p className="mt-3 text-base text-ink/70">{account.email}</p>
          </div>
          <SignOutForm />
        </div>

        <dl className="grid gap-4 py-8 sm:grid-cols-[10rem_1fr]">
          <dt className="text-sm font-semibold">Name</dt>
          <dd className="text-base text-ink/80">{account.name}</dd>
          <dt className="text-sm font-semibold">Role</dt>
          <dd className="text-base capitalize text-ink/80">{account.role}</dd>
        </dl>

        <section className="border border-madder/35 bg-white/50 p-5 sm:p-6">
          <h2 className="font-serif text-2xl">Delete my data</h2>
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
