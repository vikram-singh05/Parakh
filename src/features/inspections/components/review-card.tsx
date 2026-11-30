import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requestReview } from "../actions";
import type { ReviewView } from "../queries";

export async function ReviewCard({
  inspectionId,
  review,
  canRequest,
  signedIn,
}: {
  inspectionId: string;
  review: ReviewView | null;
  canRequest: boolean;
  signedIn: boolean;
}) {
  const t = await getTranslations("Report.review");

  return (
    <section aria-labelledby="review-title" className="border border-ink/20 p-4 sm:p-5">
      <h2 id="review-title" className="font-serif text-xl">
        {t("title")}
      </h2>

      {review ? (
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink/70">
          <p className="font-semibold text-ink/80">
            {review.status === "answered" ? t("answered") : t("pending")}
          </p>
          {review.status === "answered" && review.note ? (
            <>
              <p className="whitespace-pre-line border-l border-verdigris pl-3 text-ink/80">
                {review.note}
              </p>
              <p className="text-2xs">
                {t("respondedBy", { name: review.responderName ?? t("unknownCurator") })}
              </p>
            </>
          ) : null}
        </div>
      ) : canRequest ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">{t("requestBody")}</p>
          <form action={requestReview} className="mt-4">
            <input type="hidden" name="inspectionId" value={inspectionId} />
            <button
              type="submit"
              className="min-h-11 border border-ink/30 px-4 text-sm font-semibold hover:border-vat hover:text-vat"
            >
              {t("request")}
            </button>
          </form>
        </>
      ) : !signedIn ? (
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          {t("signIn")}{" "}
          <Link
            href="/sign-in"
            className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
          >
            {t("request")}
          </Link>
        </p>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-ink/65">{t("afterComplete")}</p>
      )}
    </section>
  );
}
