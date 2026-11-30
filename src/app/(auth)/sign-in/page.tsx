import type { Metadata } from "next";
import { SignInForm } from "@/features/accounts/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  return (
    <>
      <h1 className="mt-14 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
        Sign in
      </h1>
      <p className="mt-4 max-w-sm text-base leading-relaxed text-ink/70">
        Return to your inspection record. Your account keeps private photos and reports together.
      </p>
      <SignInForm />
    </>
  );
}
