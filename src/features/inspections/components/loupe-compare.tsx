"use client";

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import type { InspectionAngle } from "../angles";
import type { ReportReference } from "../report-types";
import { inspectionImageUrl, referenceImageUrl } from "../image-urls";

type Point = { x: number; y: number };

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const START_ZOOM = 2.4;
const ZOOM_STEP = 0.4;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function LoupeCompare({
  inspectionId,
  imageId,
  imageAngle,
  imageAlt,
  reference,
  shareToken,
}: {
  inspectionId: string;
  imageId: string;
  imageAngle: InspectionAngle;
  imageAlt: string;
  reference: ReportReference;
  shareToken: string | null;
}) {
  const t = useTranslations("Report");
  const [point, setPoint] = useState<Point>({ x: 50, y: 50 });
  const [zoom, setZoom] = useState(START_ZOOM);
  const [grid, setGrid] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const photoSrc = inspectionImageUrl(inspectionId, imageId, shareToken);
  const referenceSrc = referenceImageUrl(reference.referenceImageId);

  function moveLens(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setPoint({
      x: clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100),
    });
    setEngaged(true);
  }

  function changeZoom(direction: 1 | -1) {
    setZoom((current) => clamp(current + direction * ZOOM_STEP, MIN_ZOOM, MAX_ZOOM));
    setEngaged(true);
  }

  function reset() {
    setPoint({ x: 50, y: 50 });
    setZoom(START_ZOOM);
    setEngaged(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 8 : 3;
    let handled = true;

    switch (event.key) {
      case "ArrowLeft":
        setPoint((current) => ({ ...current, x: clamp(current.x - step, 0, 100) }));
        break;
      case "ArrowRight":
        setPoint((current) => ({ ...current, x: clamp(current.x + step, 0, 100) }));
        break;
      case "ArrowUp":
        setPoint((current) => ({ ...current, y: clamp(current.y - step, 0, 100) }));
        break;
      case "ArrowDown":
        setPoint((current) => ({ ...current, y: clamp(current.y + step, 0, 100) }));
        break;
      case "+":
      case "=":
        changeZoom(1);
        break;
      case "-":
        changeZoom(-1);
        break;
      case "g":
      case "G":
        setGrid((current) => !current);
        break;
      case "0":
        reset();
        break;
      default:
        handled = false;
    }

    if (handled) {
      event.preventDefault();
      setEngaged(true);
    }
  }

  function imagePanel(src: string, alt: string, label: string) {
    const lensStyle: CSSProperties = {
      width: 132,
      height: 132,
      left: `${point.x}%`,
      top: `${point.y}%`,
      transform: "translate(-50%, -50%)",
      backgroundImage: engaged ? `url("${src}")` : undefined,
      backgroundSize: `${zoom * 100}% auto`,
      backgroundPosition: `${point.x}% ${point.y}%`,
    };

    return (
      <div>
        <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-ink/70">{label}</p>
        <div
          className="relative aspect-[4/3] touch-none overflow-hidden border border-ink/20 bg-ink/5"
          tabIndex={0}
          role="group"
          aria-label={`${label}: ${alt}. ${t("loupeHelp")}`}
          onPointerMove={moveLens}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            moveLens(event);
          }}
          onPointerEnter={() => setEngaged(true)}
          onFocus={() => setEngaged(true)}
          onKeyDown={handleKeyDown}
        >
          {/* A plain img keeps the private image request's cookie and share token intact. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-full w-full object-cover" draggable={false} />
          {grid ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(238,240,235,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(238,240,235,0.7) 1px, transparent 1px)",
                backgroundSize: "10% 10%",
              }}
            />
          ) : null}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border-2 border-paper shadow-[0_0_0_1px_rgba(23,32,42,0.65)]"
            style={lensStyle}
          />
          <p className="pointer-events-none absolute bottom-2 left-2 bg-night/85 px-2 py-1 text-2xs text-cream">
            {t(`angles.${imageAngle}`)} · {engaged ? `${zoom.toFixed(1)}×` : t("focusOrMove")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-ink/20 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl">{t("compare")}</h2>
          <p className="mt-1 max-w-[58ch] text-sm leading-relaxed text-ink/65">
            {t("loupeIntro", { angle: t(`angles.${imageAngle}`) })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => changeZoom(-1)}
            aria-label={t("zoomOut")}
            className="flex size-11 items-center justify-center border border-ink/25 text-xl leading-none hover:border-vat hover:text-vat"
          >
            −
          </button>
          <output
            aria-live="polite"
            className="min-w-12 text-center text-2xs tabular-nums text-ink/70"
          >
            {zoom.toFixed(1)}×
          </output>
          <button
            type="button"
            onClick={() => changeZoom(1)}
            aria-label={t("zoomIn")}
            className="flex size-11 items-center justify-center border border-ink/25 text-xl leading-none hover:border-vat hover:text-vat"
          >
            +
          </button>
          <button
            type="button"
            aria-pressed={grid}
            onClick={() => {
              setGrid((current) => !current);
              setEngaged(true);
            }}
            className={`min-h-11 border px-3 text-sm font-semibold ${
              grid ? "border-vat text-vat" : "border-ink/25 hover:border-vat hover:text-vat"
            }`}
          >
            {t("grid")}
          </button>
          <button
            type="button"
            onClick={reset}
            className="min-h-11 border border-ink/25 px-3 text-sm font-semibold hover:border-vat hover:text-vat"
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {imagePanel(photoSrc, imageAlt, t("yourPhoto", { angle: t(`angles.${imageAngle}`) }))}
        {imagePanel(
          referenceSrc,
          t("referenceAlt", {
            title: reference.specimenTitle,
            angle: t(`angles.${reference.angle}`),
          }),
          t("referenceLabel", { angle: t(`angles.${reference.angle}`) }),
        )}
      </div>

      <p className="mt-4 text-2xs leading-relaxed text-ink/70">
        {t("lensNote")} <span className="font-semibold text-ink/75">{reference.specimenTitle}</span>
        , {t("similarity", { similarity: reference.similarity.toFixed(3) })} {reference.creditLine}.{" "}
        {reference.licence}.
      </p>
      <p className="mt-2 text-2xs leading-relaxed text-ink/70">{t("keyboardHelp")}</p>
    </div>
  );
}
