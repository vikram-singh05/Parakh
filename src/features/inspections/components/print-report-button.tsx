"use client";

import { useTranslations } from "next-intl";

export function PrintReportButton() {
  const t = useTranslations("Report");

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-11 bg-vat px-4 text-sm font-semibold text-paper hover:bg-ink print:hidden"
    >
      {t("printButton")}
    </button>
  );
}
