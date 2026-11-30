import { getTranslations } from "next-intl/server";
import { setInspectionSharing } from "../actions";
import type { ShareState } from "../queries";
import { CopyLink } from "./copy-link";
import { DeleteInspectionForm } from "./delete-inspection-form";

export async function ReportActions({
  inspectionId,
  shareState,
  shareUrl,
}: {
  inspectionId: string;
  shareState: ShareState;
  shareUrl: string | null;
}) {
  const t = await getTranslations("Report.actions");
  const enabled = Boolean(shareState.enabled && shareState.token);

  return (
    <section aria-labelledby="actions-title" className="border-t border-ink/20 pt-8">
      <h2 id="actions-title" className="font-serif text-2xl">
        {t("title")}
      </h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/65">{t("intro")}</p>

      <div className="mt-5 border border-ink/20 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl">{t("shareTitle")}</h3>
            <p className="mt-1 text-sm text-ink/65">{enabled ? t("on") : t("off")}</p>
          </div>
          <form action={setInspectionSharing}>
            <input type="hidden" name="inspectionId" value={inspectionId} />
            <input type="hidden" name="enabled" value={enabled ? "false" : "true"} />
            <button
              type="submit"
              className="min-h-11 border border-ink/30 px-4 text-sm font-semibold hover:border-vat hover:text-vat"
            >
              {enabled ? t("turnOff") : t("create")}
            </button>
          </form>
        </div>

        {enabled && shareUrl ? (
          <CopyLink url={shareUrl} />
        ) : (
          <p className="mt-4 border-t border-ink/15 pt-4 text-sm leading-relaxed text-ink/65">
            {t("offNote")}
          </p>
        )}
      </div>

      <div className="mt-5 border border-madder/30 p-4 sm:p-5">
        <h3 className="font-serif text-xl">{t("deleteTitle")}</h3>
        <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-ink/65">{t("deleteBody")}</p>
        <div className="mt-3">
          <DeleteInspectionForm inspectionId={inspectionId} />
        </div>
      </div>
    </section>
  );
}
