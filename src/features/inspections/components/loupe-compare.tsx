"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslations } from "next-intl";
import type { InspectionAngle } from "../angles";
import type { ReportReference } from "../report-types";
import type { LensMedia } from "@/lib/loupe";
import { useLoupe, type LoupeTarget } from "@/lib/use-loupe";
import { inspectionImageUrl, referenceImageUrl } from "../image-urls";

type Side = "photo" | "reference";

const LENS_SIZE = 132;
const PHOTO = 0;
const REFERENCE = 1;

function readNaturalSize(panel: HTMLDivElement | null, media: RefObject<LensMedia | null>) {
  const image = panel?.querySelector("img");
  if (image?.complete && image.naturalWidth > 0) {
    media.current = { width: image.naturalWidth, height: image.naturalHeight };
  }
}

/**
 * The report magnifier: your photograph and the nearest reference side by
 * side, one glass on each. Pointer, zoom and keyboard behaviour come from
 * `useLoupe`; this file draws the frame and the grid overlay.
 */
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
  const [grid, setGrid] = useState(false);
  const photoPanelRef = useRef<HTMLDivElement>(null);
  const referencePanelRef = useRef<HTMLDivElement>(null);
  const photoLensRef = useRef<HTMLDivElement>(null);
  const referenceLensRef = useRef<HTMLDivElement>(null);
  const photoMedia = useRef<LensMedia | null>(null);
  const referenceMedia = useRef<LensMedia | null>(null);
  const targets = useMemo<LoupeTarget[]>(
    () => [
      { panel: photoPanelRef, lens: photoLensRef, media: photoMedia },
      { panel: referencePanelRef, lens: referenceLensRef, media: referenceMedia },
    ],
    [],
  );

  const loupe = useLoupe({
    targets,
    size: LENS_SIZE,
    minZoom: 1,
    maxZoom: 6,
    startZoom: 2.4,
    onExtraKey: (key) => {
      if (key !== "g" && key !== "G") return false;
      setGrid((current) => !current);
      return true;
    },
  });

  const { repaint } = loupe;

  // A cached photograph can finish before React adds its load handler, so read
  // the natural size once after mount as well.
  useEffect(() => {
    readNaturalSize(photoPanelRef.current, photoMedia);
    readNaturalSize(referencePanelRef.current, referenceMedia);
    repaint();
  }, [repaint]);

  const photoSrc = inspectionImageUrl(inspectionId, imageId, shareToken);
  const referenceSrc = referenceImageUrl(reference.referenceImageId);

  function imagePanel(side: Side, src: string, alt: string, label: string) {
    const index = side === "photo" ? PHOTO : REFERENCE;
    const panelRef = targets[index].panel;
    const lensRef = targets[index].lens;

    return (
      <div>
        <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-ink/70">{label}</p>
        <div
          ref={panelRef}
          className="relative aspect-[4/3] touch-none overflow-hidden border border-ink/20 bg-ink/5"
          tabIndex={0}
          role="group"
          aria-label={`${label}: ${alt}. ${t("loupeHelp")}`}
          onPointerMove={(event) => loupe.move(event, index)}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            loupe.move(event, index);
          }}
          onPointerEnter={loupe.engage}
          onFocus={loupe.engage}
          onKeyDown={loupe.keyDown}
        >
          {/* A plain img keeps the private image request's cookie and share token intact. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="h-full w-full object-cover"
            draggable={false}
            onLoad={(event) => {
              const image = event.currentTarget;
              (side === "photo" ? photoMedia : referenceMedia).current =
                image.naturalWidth > 0
                  ? { width: image.naturalWidth, height: image.naturalHeight }
                  : null;
              repaint();
            }}
          />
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
            ref={lensRef}
            aria-hidden="true"
            className="loupe-lens pointer-events-none absolute rounded-full"
            style={{
              width: LENS_SIZE,
              height: LENS_SIZE,
              backgroundImage: `url("${src}")`,
            }}
          >
            <div className="size-full rounded-full border-2 border-paper shadow-[0_0_0_1px_rgba(23,32,42,0.65)]" />
          </div>
          <p className="pointer-events-none absolute bottom-2 left-2 bg-night/85 px-2 py-1 text-2xs text-cream">
            {t(`angles.${imageAngle}`)} ·{" "}
            {loupe.engaged ? `${loupe.zoom.toFixed(1)}×` : t("focusOrMove")}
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
            onClick={() => loupe.zoomBy(-1)}
            aria-label={t("zoomOut")}
            className="flex size-11 items-center justify-center border border-ink/25 text-xl leading-none hover:border-vat hover:text-vat"
          >
            −
          </button>
          <output
            aria-live="polite"
            className="min-w-12 text-center text-2xs tabular-nums text-ink/70"
          >
            {loupe.zoom.toFixed(1)}×
          </output>
          <button
            type="button"
            onClick={() => loupe.zoomBy(1)}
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
              loupe.engage();
            }}
            className={`min-h-11 border px-3 text-sm font-semibold ${
              grid ? "border-vat text-vat" : "border-ink/25 hover:border-vat hover:text-vat"
            }`}
          >
            {t("grid")}
          </button>
          <button
            type="button"
            onClick={loupe.reset}
            className="min-h-11 border border-ink/25 px-3 text-sm font-semibold hover:border-vat hover:text-vat"
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {imagePanel(
          "photo",
          photoSrc,
          imageAlt,
          t("yourPhoto", { angle: t(`angles.${imageAngle}`) }),
        )}
        {imagePanel(
          "reference",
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
