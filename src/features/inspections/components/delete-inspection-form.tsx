"use client";

import { deleteInspection } from "../actions";
import { useTranslations } from "next-intl";

export function DeleteInspectionForm({ inspectionId }: { inspectionId: string }) {
  const t = useTranslations("Report.actions");

  return (
    <form
      action={deleteInspection}
      onSubmit={(event) => {
        if (!window.confirm(t("deleteConfirm"))) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="inspectionId" value={inspectionId} />
      <button
        type="submit"
        className="min-h-11 border border-madder/60 px-4 text-sm font-semibold text-madder hover:bg-madder hover:text-paper"
      >
        {t("deleteButton")}
      </button>
    </form>
  );
}
