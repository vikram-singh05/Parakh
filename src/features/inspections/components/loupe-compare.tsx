"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTranslations } from "next-intl";
import type { InspectionAngle } from "../angles";
import type { ReportReference } from "../report-types";
import { paintLoupe, type LensMedia } from "@/lib/loupe";
import { inspectionImageUrl, referenceImageUrl } from "../image-urls";

type Point = { x: number; y: number };
type Side = "photo" | "reference";

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const START_ZOOM = 2.4;
const ZOOM_STEP = 0.4;
const LENS_SIZE = 132;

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
  const [zoom, setZoom] = useState(START_ZOOM);
  const [grid, setGrid] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const photoPanelRef = useRef<HTMLDivElement>(null);
  const referencePanelRef = useRef<HTMLDivElement>(null);
  const photoLensRef = useRef<HTMLDivElement>(null);
  const referenceLensRef = useRef<HTMLDivElement>(null);
  const pointRef = useRef<Point>({ x: 50, y: 50 });
  const photoMediaRef = useRef<LensMedia | null>(null);
  const referenceMediaRef = useRef<LensMedia | null>(null);
  const zoomRef = useRef(START_ZOOM);
  const frameRef = useRef<number | null>(null);
  const pendingRef = useRef<(Point & { side: Side }) | null>(null);
  const engagedRef = useRef(false);
  const photoSrc = inspectionImageUrl(inspectionId, imageId, shareToken);
  const referenceSrc = referenceImageUrl(reference.referenceImageId);

  const engage = useCallback(() => {
    if (engagedRef.current) return;
    engagedRef.current = true;
    setEngaged(true);
  }, []);

  const paintPoint = useCallback((point: Point) => {
    const photoPanel = photoPanelRef.current;
    if (photoPanel) {
      paintLoupe({
        lens: photoLensRef.current,
        panel: photoPanel.getBoundingClientRect(),
        media: photoMediaRef.current,
        point,
        zoom: zoomRef.current,
        size: LENS_SIZE,
      });
    }

    const referencePanel = referencePanelRef.current;
    if (referencePanel) {
      paintLoupe({
        lens: referenceLensRef.current,
        panel: referencePanel.getBoundingClientRect(),
        media: referenceMediaRef.current,
        point,
        zoom: zoomRef.current,
        size: LENS_SIZE,
      });
    }
  }, []);

  const flush = useCallback(() => {
    frameRef.current = null;
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;

    const panel = pending.side === "photo" ? photoPanelRef.current : referencePanelRef.current;
    if (!panel) return;

    const rect = panel.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const point = {
      x: clamp(((pending.x - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((pending.y - rect.top) / rect.height) * 100, 0, 100),
    };
    pointRef.current = point;
    paintPoint(point);
  }, [paintPoint]);

  useEffect(() => {
    // A cached image can finish before React attaches its load handler, so
    // read the natural size once after mount as well.
    const photo = photoPanelRef.current?.querySelector("img");
    if (photo?.complete && photo.naturalWidth > 0) {
      photoMediaRef.current = { width: photo.naturalWidth, height: photo.naturalHeight };
    }

    const referenceImage = referencePanelRef.current?.querySelector("img");
    if (referenceImage?.complete && referenceImage.naturalWidth > 0) {
      referenceMediaRef.current = {
        width: referenceImage.naturalWidth,
        height: referenceImage.naturalHeight,
      };
    }

    paintPoint(pointRef.current);
  }, [paintPoint]);

  useEffect(() => {
    const photo = photoPanelRef.current;
    const referencePanel = referencePanelRef.current;
    if (!photo || !referencePanel || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => paintPoint(pointRef.current));
    observer.observe(photo);
    observer.observe(referencePanel);
    return () => observer.disconnect();
  }, [paintPoint]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  function handleImageLoad(side: Side, image: HTMLImageElement) {
    const media =
      image.naturalWidth > 0 && image.naturalHeight > 0
        ? { width: image.naturalWidth, height: image.naturalHeight }
        : null;

    if (side === "photo") {
      photoMediaRef.current = media;
    } else {
      referenceMediaRef.current = media;
    }
    paintPoint(pointRef.current);
  }

  function moveLens(event: PointerEvent<HTMLDivElement>, side: Side) {
    engage();
    pendingRef.current = { x: event.clientX, y: event.clientY, side };
    if (frameRef.current === null) {
      frameRef.current = window.requestAnimationFrame(flush);
    }
  }

  function changeZoom(direction: 1 | -1) {
    const next = clamp(zoomRef.current + direction * ZOOM_STEP, MIN_ZOOM, MAX_ZOOM);
    zoomRef.current = next;
    setZoom(next);
    paintPoint(pointRef.current);
    engage();
  }

  function reset() {
    pointRef.current = { x: 50, y: 50 };
    zoomRef.current = START_ZOOM;
    setZoom(START_ZOOM);
    paintPoint(pointRef.current);
    engage();
  }

  function nudge(dx: number, dy: number) {
    const current = pointRef.current;
    const next = {
      x: clamp(current.x + dx, 0, 100),
      y: clamp(current.y + dy, 0, 100),
    };
    pointRef.current = next;
    paintPoint(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 8 : 3;
    let handled = true;

    switch (event.key) {
      case "ArrowLeft":
        nudge(-step, 0);
        break;
      case "ArrowRight":
        nudge(step, 0);
        break;
      case "ArrowUp":
        nudge(0, -step);
        break;
      case "ArrowDown":
        nudge(0, step);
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
      engage();
    }
  }

  function imagePanel(side: Side, src: string, alt: string, label: string) {
    const panelRef = side === "photo" ? photoPanelRef : referencePanelRef;
    const lensRef = side === "photo" ? photoLensRef : referenceLensRef;

    return (
      <div>
        <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-ink/70">{label}</p>
        <div
          ref={panelRef}
          className="relative aspect-[4/3] touch-none overflow-hidden border border-ink/20 bg-ink/5"
          tabIndex={0}
          role="group"
          aria-label={`${label}: ${alt}. ${t("loupeHelp")}`}
          onPointerMove={(event) => moveLens(event, side)}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            moveLens(event, side);
          }}
          onPointerEnter={engage}
          onFocus={engage}
          onKeyDown={handleKeyDown}
        >
          {/* A plain img keeps the private image request's cookie and share token intact. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="h-full w-full object-cover"
            draggable={false}
            onLoad={(event) => handleImageLoad(side, event.currentTarget)}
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
              engage();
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
