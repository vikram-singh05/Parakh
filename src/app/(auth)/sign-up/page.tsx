import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/features/accounts/components/sign-up-form";
import { nextPathOrNull } from "@/lib/next-path";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Create an account",
};

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default async function SignUpPage({ searchParams }: Props) {
  const next = nextPathOrNull((await searchParams).next);

  // A signed-in visitor has nothing to do on the sign-up form.
  if (await getSession()) {
    redirect(next ?? "/account");
  }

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
        <SignUpForm next={next} />
      </div>
    </>
  );
}
