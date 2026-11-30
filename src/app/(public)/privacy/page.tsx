import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Parakh stores, why it stores it, which service processes inspection photos, and how to delete your account.",
};

const headingClass = "mt-9 font-serif text-2xl";

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="text-sm text-ink/65">
        <Link href="/" className="underline decoration-ink/25 underline-offset-4 hover:text-vat">
          Parakh
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">Privacy</span>
      </nav>

      <h1 className="mt-7 font-serif text-4xl leading-tight tracking-tight">Privacy</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink/70">
        This page explains what the Parakh build stores, which service sees inspection photographs,
        and what happens when you delete your account.
      </p>
      <p className="mt-2 text-sm text-ink/65">Last updated 15 November 2026.</p>

      <h2 className={headingClass}>What we store</h2>
      <ul className="mt-3 space-y-2 text-base leading-relaxed text-ink/75">
        <li>Your name, email address and a password hash for the account.</li>
        <li>A session cookie, so the application knows which account is signed in.</li>
        <li>
          Inspection records you create: up to five photographs, the closest craft comparison, the
          computed feature observations and the report text.
        </li>
        <li>
          If you use inspection without an account, a random guest token in a cookie and a hash of
          that token against the inspection. We also store a one-way hash of the request IP address
          to enforce the guest daily limit.
        </li>
        <li>
          Curator audit rows: the action, the affected record and the account id of the curator.
        </li>
      </ul>

      <h2 className={headingClass}>Why we store it</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        Account details identify the owner of a report. Inspection records produce the comparison.
        Audit rows show who verified a craft or published a record. We do not use the data for
        advertising, and this build has no analytics script.
      </p>

      <h2 className={headingClass}>Inspection photographs and model processing</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        When an inspection runs, the photographs are embedded for similarity search against verified
        references, and up to three reference views plus your photographs are sent to Google&apos;s
        Gemini API for feature observations. This project uses the free tier, and Google may use
        free-tier inputs to improve its products. Do not upload a confidential or third-party image
        unless you have permission. The application sends no photograph until you choose to run an
        inspection.
      </p>

      <h2 className={headingClass}>Where the data lives</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        Account, craft, GI and inspection rows live in a Postgres database. Inspection photographs
        live in a private Vercel Blob store; they are served through the application, not from a
        public bucket URL. The application logs record errors and request metadata, not image bytes.
      </p>

      <h2 className={headingClass}>How long we keep it</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        Account and inspection data remain until you delete them. A report has a delete action that
        removes the inspection, its observations, matches and stored photographs. The account page
        can delete the whole account and its remaining inspections. Curator audit rows remain so the
        verification history is not erased; the account link becomes null, so the row no longer
        identifies you.
      </p>

      <h2 className={headingClass}>Cookies</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        There are two cookies. The Better Auth session cookie identifies an account. A separate
        guest cookie holds a random token so this browser can reopen its guest inspection; the
        database stores only a hash of it. Both are HTTP-only, SameSite Lax, and Secure in
        production. There are no advertising or analytics cookies.
      </p>

      <h2 className={headingClass}>Sharing</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        Sharing is off by default. If you create a share link, anyone with that unguessable link can
        read the report and its photographs. They cannot edit or delete it. Turning sharing off
        stops the link working; deleting the inspection removes the report and its stored images.
      </p>

      <h2 className={headingClass}>Your choices</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        You can delete an inspection from its report, or delete your account from the{" "}
        <Link
          href="/account"
          className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
        >
          account page
        </Link>
        . Signing out removes the session cookie. Clearing the guest cookie removes access to guest
        inspections from this browser; the records are not erased by clearing it. If you need a
        correction that the interface does not offer, contact the project team through the course
        submission channel.
      </p>

      <h2 className={headingClass}>Limits</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        Parakh compares visible features. A photograph cannot establish fibre, dye chemistry, metal
        content, workshop, age or legal origin. A GI record is a registration, not proof that a
        particular object was made by an authorised producer.
      </p>

      <h2 className={headingClass}>Landing photograph</h2>
      <p className="mt-3 text-base leading-relaxed text-ink/75">
        The Banarasi detail on the landing page is by Anilbhardwajnoida, licensed{" "}
        <a
          href="https://creativecommons.org/licenses/by-sa/3.0/"
          target="_blank"
          rel="license noreferrer"
          className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
        >
          CC BY-SA 3.0
        </a>
        , via{" "}
        <a
          href="https://commons.wikimedia.org/wiki/File:Konia,_brocade_sari.jpg"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
        >
          Wikimedia Commons
        </a>
        . It is cropped and re-encoded. It is a reference photograph, not a verified specimen.
      </p>
    </article>
  );
}
