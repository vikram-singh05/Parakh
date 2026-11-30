"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  INSPECTION_ANGLES,
  REQUIRED_ANGLES,
  missingRequiredAngles,
  type InspectionAngle,
} from "../angles";
import { compressInspectionImage } from "../image-client";

type Shot = {
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
};

type ShotMap = Partial<Record<InspectionAngle, Shot>>;
type FieldError = { angle: InspectionAngle; message: string };

function parseError(payload: unknown, fallback: string): { message: string; fields: FieldError[] } {
  if (!payload || typeof payload !== "object" || !("error" in payload)) {
    return { message: fallback, fields: [] };
  }

  const error = (payload as { error?: { message?: string; images?: FieldError[] } }).error;
  return {
    message: error?.message ?? fallback,
    fields: Array.isArray(error?.images)
      ? error.images.map((item) => ({
          angle: item.angle,
          message: item.message,
        }))
      : [],
  };
}

export function CaptureFlow() {
  const t = useTranslations("Capture");
  const router = useRouter();
  const [shots, setShots] = useState<ShotMap>({});
  const [busyAngle, setBusyAngle] = useState<InspectionAngle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const inputs = useRef<Partial<Record<InspectionAngle, HTMLInputElement | null>>>({});
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const current = previews.current;
    return () => {
      for (const url of current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const ready = INSPECTION_ANGLES.filter((angle) => Boolean(shots[angle]));
  const missing = missingRequiredAngles(ready);
  const progress =
    missing.length > 0
      ? t("progressMissing", {
          ready: ready.length,
          total: INSPECTION_ANGLES.length,
          missing: missing.map((angle) => t(`angles.${angle}`)).join(", "),
        })
      : t("progressReady", { ready: ready.length, total: INSPECTION_ANGLES.length });

  function replaceShot(angle: InspectionAngle, next: Shot) {
    setShots((current) => {
      const previous = current[angle];
      if (previous) {
        URL.revokeObjectURL(previous.previewUrl);
        previews.current.delete(previous.previewUrl);
      }
      previews.current.add(next.previewUrl);
      return { ...current, [angle]: next };
    });
  }

  function removeShot(angle: InspectionAngle) {
    setShots((current) => {
      const previous = current[angle];
      if (previous) {
        URL.revokeObjectURL(previous.previewUrl);
        previews.current.delete(previous.previewUrl);
      }
      const next = { ...current };
      delete next[angle];
      return next;
    });
    setFieldErrors((current) => current.filter((item) => item.angle !== angle));
  }

  async function handleFile(angle: InspectionAngle, file: File | undefined) {
    if (!file) {
      return;
    }

    setError("");
    setFieldErrors((current) => current.filter((item) => item.angle !== angle));
    setBusyAngle(angle);

    try {
      const compressed = await compressInspectionImage(file);
      replaceShot(angle, {
        blob: compressed.blob,
        previewUrl: URL.createObjectURL(compressed.blob),
        width: compressed.width,
        height: compressed.height,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The photograph could not be prepared.");
    } finally {
      setBusyAngle(null);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (missing.length > 0 || submitting) {
      return;
    }

    setSubmitting(true);
    setError("");
    setFieldErrors([]);

    const form = new FormData();
    for (const angle of INSPECTION_ANGLES) {
      const shot = shots[angle];
      if (shot) {
        form.append(angle, shot.blob, `${angle}.webp`);
      }
    }

    try {
      const response = await fetch("/api/v1/inspections", {
        method: "POST",
        body: form,
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const parsed = parseError(payload, t("genericError"));
        setError(parsed.message);
        setFieldErrors(parsed.fields);
        return;
      }

      const result = payload as { inspectionId?: string };
      if (!result.inspectionId) {
        setError(t("identifierError"));
        return;
      }

      router.push(`/inspections/${result.inspectionId}`);
    } catch {
      setError(t("connectionError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      <div className="card-surface px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-ink">{t("progressTitle")}</p>
          <output aria-live="polite" className="text-sm tabular-nums text-ink/70">
            {ready.length} / {INSPECTION_ANGLES.length}
          </output>
        </div>
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10"
          role="progressbar"
          aria-label={t("progressLabel")}
          aria-valuemin={0}
          aria-valuemax={INSPECTION_ANGLES.length}
          aria-valuenow={ready.length}
        >
          <div
            className="h-full rounded-full bg-vat transition-[width]"
            style={{ width: `${(ready.length / INSPECTION_ANGLES.length) * 100}%` }}
          />
        </div>
        <p role="status" aria-live="polite" className="mt-3 text-sm leading-relaxed text-ink/70">
          {progress}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {INSPECTION_ANGLES.map((angle) => {
          const shot = shots[angle];
          const required = (REQUIRED_ANGLES as readonly InspectionAngle[]).includes(angle);
          const fieldError = fieldErrors.find((item) => item.angle === angle);
          const inputId = `inspection-${angle}`;

          return (
            <section
              key={angle}
              aria-labelledby={`${inputId}-title`}
              className={`rounded-2xl border bg-surface/75 p-4 shadow-[0_24px_50px_-50px_rgba(22,32,46,0.8)] sm:p-5 ${fieldError ? "border-madder" : "border-ink/10"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id={`${inputId}-title`} className="font-serif text-xl">
                    {t(`angles.${angle}`)}
                  </h2>
                  <p className="mt-1.5 inline-flex items-center rounded-full bg-paper-deep px-2 py-0.5 text-2xs font-medium text-ink/65">
                    {required ? t("required") : t("optional")}
                  </p>
                </div>
                <span className="text-2xs tabular-nums text-ink/70">
                  {shot ? t("ready") : busyAngle === angle ? t("preparing") : t("notAdded")}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink/70">{t(`guidance.${angle}`)}</p>

              {shot ? (
                <div className="mt-4">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-ink/10 bg-ink/5">
                    {/* Object URL previews are local to the browser; next/image cannot optimise them. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={shot.previewUrl}
                      alt={t("previewAlt", { angle: t(`angles.${angle}`) })}
                      width={shot.width}
                      height={shot.height}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => inputs.current[angle]?.click()}
                      className="min-h-10 rounded-full border border-ink/20 bg-surface px-4 text-2xs font-semibold transition-colors hover:border-vat/50 hover:text-vat"
                    >
                      {t("retake")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeShot(angle)}
                      className="min-h-11 px-1 text-sm text-ink/65 underline decoration-ink/30 underline-offset-4 hover:text-vat"
                    >
                      {t("remove")}
                    </button>
                  </div>
                </div>
              ) : null}

              <label
                htmlFor={inputId}
                className="mt-4 flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-dashed border-ink/25 bg-paper/60 px-3 text-sm font-semibold transition-colors hover:border-vat/60 hover:bg-surface hover:text-vat focus-within:border-vat focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-vat"
              >
                {busyAngle === angle
                  ? t("preparingPhoto")
                  : shot
                    ? t("takeAnother")
                    : t("openCamera")}
              </label>
              <input
                ref={(node) => {
                  inputs.current[angle] = node;
                }}
                id={inputId}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? `${inputId}-error` : undefined}
                onChange={(event) => {
                  void handleFile(angle, event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />

              {fieldError ? (
                <p
                  id={`${inputId}-error`}
                  className="mt-3 text-sm leading-relaxed text-madder"
                  role="alert"
                >
                  {fieldError.message}
                </p>
              ) : null}
            </section>
          );
        })}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-madder/30 bg-madder/5 px-4 py-3 text-sm leading-relaxed text-madder"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-4 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-lg text-sm leading-relaxed text-ink/65">{t("privateNote")}</p>
        <button
          type="submit"
          disabled={missing.length > 0 || submitting || Boolean(busyAngle)}
          className="btn btn-primary min-h-12 disabled:cursor-not-allowed disabled:bg-ink/35 disabled:shadow-none"
        >
          {submitting ? t("submitting") : t("submit")}
        </button>
      </div>
    </form>
  );
}
