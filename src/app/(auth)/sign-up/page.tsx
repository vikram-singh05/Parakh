import type { Metadata } from "next";
import { SignUpForm } from "@/features/accounts/components/sign-up-form";

export const metadata: Metadata = {
  title: "Create an account",
};

export default function SignUpPage() {
  return (
    <>
      <p className="eyebrow w-fit">
        <span aria-hidden="true" className="size-2 rounded-full bg-verdigris" />
        New account
      </p>
      <h1 className="mt-5 font-serif text-4xl leading-[1.05] tracking-tight sm:text-[2.75rem]">
        Create an account
      </h1>
      <p className="mt-3 max-w-sm text-base leading-relaxed text-ink/70">
        An account is needed for an inspection, so your photos stay private and you can delete them
        later.
      </p>
      <div className="card-surface mt-7 p-6 sm:p-7">
        <SignUpForm />
      </div>
    </>
  );
}
