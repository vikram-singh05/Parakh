"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

export function CopyLink({ url }: { url: string }) {
  const t = useTranslations("Report.actions");
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      input.current?.select();
      setCopied(false);
    }
  }

  return (
    <div className="mt-3">
      <label htmlFor="share-link" className="text-2xs font-semibold text-ink/65">
        {t("shareLabel")}
      </label>
      <div className="mt-1 flex flex-col gap-2 sm:flex-row">
        <input
          ref={input}
          id="share-link"
          readOnly
          value={url}
          className="min-h-11 min-w-0 flex-1 border border-ink/25 bg-surface/40 px-3 text-sm text-ink/75"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-11 border border-ink/30 px-4 text-sm font-semibold hover:border-vat hover:text-vat"
        >
          {copied ? t("copied") : t("copy")}
        </button>
      </div>
      <p aria-live="polite" className="mt-2 text-2xs leading-relaxed text-ink/70">
        {copied ? t("copiedNote") : t("note")}
      </p>
    </div>
  );
}
