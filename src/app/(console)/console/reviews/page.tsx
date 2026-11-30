import type { Metadata } from "next";
import Link from "next/link";
import { formatDate } from "@/features/crafts/format";
import { respondToReview } from "@/features/inspections/actions";
import { listPendingReviews } from "@/features/inspections/queries";
import { requireRole } from "@/server/auth/require-role";

export const metadata: Metadata = {
  title: "Expert reviews · Console",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const statusMessages: Record<string, string> = {
  saved: "The review note was saved and the buyer can now read it.",
  invalid: "Write between 20 and 2,000 characters before sending the note.",
  closed: "That request was already answered or closed. Reload the queue.",
  error: "The note was not saved. Try again.",
};

export default async function ConsoleReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireRole("curator", "admin");
  const [reviews, query] = await Promise.all([listPendingReviews(), searchParams]);
  const message = query.status ? statusMessages[query.status] : undefined;

  return (
    <div>
      <header className="border-b border-ink/15 pb-7">
        <p className="text-sm font-semibold text-vat">Curator queue</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Expert reviews</h1>
        <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
          Buyers can ask for a curator&apos;s note on a completed inspection. Read the report, then
          leave a short observation. This is not a certificate and does not change the calculated
          band.
        </p>
      </header>

      {message ? (
        <p
          role="status"
          className="mt-5 border-l-2 border-vat bg-vat/5 px-4 py-3 text-sm leading-relaxed text-ink/75"
        >
          {message}
        </p>
      ) : null}

      {reviews.length === 0 ? (
        <p className="mt-7 border-y border-ink/15 py-6 text-sm leading-relaxed text-ink/65">
          No review requests are waiting.
        </p>
      ) : (
        <ul className="mt-7 space-y-5">
          {reviews.map((review) => (
            <li key={review.inspectionId} className="border border-ink/20 p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl">
                    {review.craftName ?? "Craft not identified"}
                  </h2>
                  <p className="mt-1 text-sm text-ink/70">
                    Requested by {review.requesterName} on {formatDate(review.requestedAt)}
                  </p>
                </div>
                <Link
                  href={`/inspections/${review.inspectionId}`}
                  className="text-sm underline decoration-ink/25 underline-offset-4 hover:text-vat"
                >
                  Open report
                </Link>
              </div>

              <form action={respondToReview} className="mt-4">
                <input type="hidden" name="inspectionId" value={review.inspectionId} />
                <label
                  htmlFor={`note-${review.inspectionId}`}
                  className="text-sm font-semibold text-ink/80"
                >
                  Curator note
                </label>
                <p id={`note-hint-${review.inspectionId}`} className="mt-1 text-sm text-ink/65">
                  Say what you checked and what the buyer should ask next. Do not certify an object.
                </p>
                <textarea
                  id={`note-${review.inspectionId}`}
                  name="note"
                  required
                  minLength={20}
                  maxLength={2000}
                  aria-describedby={`note-hint-${review.inspectionId}`}
                  rows={4}
                  className="mt-2 w-full border border-ink/25 bg-surface/40 px-3 py-2 text-sm text-ink"
                />
                <button
                  type="submit"
                  className="mt-3 min-h-11 bg-vat px-4 text-sm font-semibold text-paper hover:bg-ink"
                >
                  Send review note
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
