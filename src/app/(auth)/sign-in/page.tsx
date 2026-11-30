import type { Metadata } from "next";
import { SignInForm } from "@/features/accounts/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  return (
    <>
      <p className="eyebrow w-fit">
        <span aria-hidden="true" className="size-2 rounded-full bg-vat" />
        Account
      </p>
      <h1 className="mt-5 font-serif text-4xl leading-[1.05] tracking-tight sm:text-[2.75rem]">
        Sign in
      </h1>
      <p className="mt-3 max-w-sm text-base leading-relaxed text-ink/70">
        Return to your inspection record. Your account keeps private photos and reports together.
      </p>
      <div className="card-surface mt-7 p-6 sm:p-7">
        <SignInForm />
      </div>
    </>
  );
}
