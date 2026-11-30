"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

type AnalysisState = "idle" | "running" | "error";

export function AnalysisTrigger({
  inspectionId,
  status,
}: {
  inspectionId: string;
  status: "queued" | "analysing" | "complete" | "failed";
}) {
  const t = useTranslations("Report.analysis");
  const router = useRouter();
  const [state, setState] = useState<AnalysisState>("idle");
  const [error, setError] = useState("");
  const started = useRef(false);

  const run = useCallback(async () => {
    setState("running");
    setError("");

    try {
      const response = await fetch(`/api/v1/inspections/${inspectionId}/analyse`, {
        method: "POST",
      });

      if (response.ok) {
        router.refresh();
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (response.status === 409) {
        setState("idle");
        setError(t("alreadyRunning"));
        return;
      }

      setState("error");
      setError(payload?.error?.message ?? t("failed"));
    } catch {
      setState("error");
      setError(t("connection"));
    }
  }, [inspectionId, router, t]);

  useEffect(() => {
    if (status === "queued" && !started.current) {
      started.current = true;
      void run();
    }

    if (status === "queued" || status === "analysing") {
      const timer = window.setInterval(() => router.refresh(), 4_000);
      return () => window.clearInterval(timer);
    }
  }, [router, run, status]);

  if (status === "complete") {
    return null;
  }

  const running = state === "running" || status === "analysing";

  return (
    <div className="mt-5 border-t border-ink/15 pt-4" role="status" aria-live="polite">
      <p className="text-sm leading-relaxed text-ink/70">
        {running ? t("running") : error || t("notStarted")}
      </p>
      {!running && (status === "failed" || state === "error" || state === "idle") ? (
        <button
          type="button"
          onClick={() => void run()}
          className="mt-3 min-h-11 border border-ink/30 px-4 text-sm font-semibold hover:border-vat hover:text-vat"
        >
          {status === "failed" ? t("retry") : t("start")}
        </button>
      ) : null}
    </div>
  );
}
