import type { Metadata } from "next";
import { SignUpForm } from "@/features/accounts/components/sign-up-form";

export const metadata: Metadata = {
  title: "Create an account",
};

export default function SignUpPage() {
  return (
    <>
      <h1 className="mt-14 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
        Create an account
      </h1>
      <p className="mt-4 max-w-sm text-base leading-relaxed text-ink/70">
        An account is needed for an inspection, so your photos stay private and you can delete them
        later.
      </p>
      <SignUpForm />
    </>
  );
}
