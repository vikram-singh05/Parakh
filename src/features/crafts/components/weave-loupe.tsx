"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTranslations } from "next-intl";
import type { ReferencePhotograph } from "../reference-photograph";

type Point = { x: number; y: number };

const MIN_ZOOM = 1.4;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.4;
const START_ZOOM = 2.4;
const LENS_SIZE = 142;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function WeaveLoupe({ photograph }: { photograph: ReferencePhotograph }) {
  const t = useTranslations("Loupe");
  const [zoom, setZoom] = useState(START_ZOOM);
  const [engaged, setEngaged] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const pointRef = useRef<Point>({ x: 50, y: 50 });
  const zoomRef = useRef(START_ZOOM);
  const frameRef = useRef<number | null>(null);
  const pendingRef = useRef<Point | null>(null);
  const engagedRef = useRef(false);

  const engage = useCallback(() => {
    if (engagedRef.current) return;
    engagedRef.current = true;
    setEngaged(true);
  }, []);

  const applyPoint = useCallback((rect: DOMRect, point: Point) => {
    const lens = lensRef.current;
    if (!lens || rect.width === 0 || rect.height === 0) return;

    const x = (point.x / 100) * rect.width;
    const y = (point.y / 100) * rect.height;

    lens.style.left = "0";
    lens.style.top = "0";
    lens.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    lens.style.backgroundPosition = `${point.x}% ${point.y}%`;
    lens.style.backgroundSize = `${zoomRef.current * 100}% auto`;
  }, []);

  const paintPoint = useCallback(
    (point: Point) => {
      const panel = panelRef.current;
      if (!panel) return;
      applyPoint(panel.getBoundingClientRect(), point);
    },
    [applyPoint],
  );

  const flush = useCallback(() => {
    frameRef.current = null;
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;

    const panel = panelRef.current;
    if (!panel) return;

    const rect = panel.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const point = {
      x: clamp(((pending.x - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((pending.y - rect.top) / rect.height) * 100, 0, 100),
    };
    pointRef.current = point;
    applyPoint(rect, point);
  }, [applyPoint]);

  useEffect(() => {
    paintPoint(pointRef.current);
  }, [paintPoint]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => paintPoint(pointRef.current));
    observer.observe(panel);
    return () => observer.disconnect();
  }, [paintPoint]);

  useEffect(() => {
    const image = new window.Image();
    image.src = photograph.loupeSrc;
  }, [photograph.loupeSrc]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  function moveLens(event: PointerEvent<HTMLDivElement>) {
    engage();
    pendingRef.current = { x: event.clientX, y: event.clientY };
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

  const lensStyle: CSSProperties = {
    width: LENS_SIZE,
    height: LENS_SIZE,
    backgroundImage: `url("${photograph.loupeSrc}")`,
  };

  return (
    <figure className="overflow-hidden rounded-3xl border border-ink/10 bg-surface shadow-[0_40px_80px_-50px_rgba(22,32,46,0.55)]">
      <div
        ref={panelRef}
        className="relative aspect-[4/3] touch-none overflow-hidden bg-ink/5"
        tabIndex={0}
        role="group"
        aria-label={t("groupLabel")}
        aria-describedby="loupe-instructions"
        onPointerMove={moveLens}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          moveLens(event);
        }}
        onPointerEnter={engage}
        onFocus={engage}
        onKeyDown={handleKeyDown}
      >
        <Image
          src={photograph.src}
          alt={photograph.alt}
          width={photograph.width}
          height={photograph.height}
          sizes="(min-width: 1024px) 44vw, 100vw"
          quality={70}
          className="h-full w-full object-cover"
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3">
          <p className="rounded-full bg-night/80 px-3 py-1.5 text-2xs font-semibold text-cream backdrop-blur-sm">
            {t("reference")}
          </p>
          <p className="rounded-full bg-cream/90 px-3 py-1.5 text-2xs font-medium tabular-nums text-night shadow-sm backdrop-blur-sm">
            {zoom.toFixed(1)}×
          </p>
        </div>

        <div
          ref={lensRef}
          aria-hidden="true"
          className="loupe-lens pointer-events-none absolute left-1/2 top-1/2"
          style={lensStyle}
        >
          <div className="size-full rounded-[1.1rem] border-2 border-white/95 shadow-[0_0_0_1px_rgba(22,32,46,0.5),0_16px_40px_-12px_rgba(0,0,0,0.55)]">
            <span className="absolute -left-px -top-px size-3 rounded-tl-[1.1rem] border-l-2 border-t-2 border-white" />
            <span className="absolute -right-px -top-px size-3 rounded-tr-[1.1rem] border-r-2 border-t-2 border-white" />
            <span className="absolute -bottom-px -left-px size-3 rounded-bl-[1.1rem] border-b-2 border-l-2 border-white" />
            <span className="absolute -bottom-px -right-px size-3 rounded-br-[1.1rem] border-b-2 border-r-2 border-white" />
          </div>
        </div>

        <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-night/80 px-3 py-1.5 text-2xs text-cream backdrop-blur-sm">
          {engaged ? `${zoom.toFixed(1)}× ${t("title")}` : t("move")}
        </p>
      </div>

      <figcaption className="px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{photograph.title}</p>
            <p
              id="loupe-instructions"
              className="mt-1 max-w-xs text-2xs leading-relaxed text-ink/65"
            >
              {t("instructions")}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-ink/10 bg-paper/70 p-1">
            <button
              type="button"
              onClick={() => changeZoom(-1)}
              aria-label={t("zoomOut")}
              className="flex size-9 items-center justify-center rounded-full text-lg leading-none text-ink/70 transition-colors hover:bg-surface hover:text-ink"
            >
              −
            </button>
            <output
              aria-live="polite"
              className="min-w-10 text-center text-2xs tabular-nums text-ink/70"
            >
              {zoom.toFixed(1)}×
            </output>
            <button
              type="button"
              onClick={() => changeZoom(1)}
              aria-label={t("zoomIn")}
              className="flex size-9 items-center justify-center rounded-full text-lg leading-none text-ink/70 transition-colors hover:bg-surface hover:text-ink"
            >
              +
            </button>
          </div>
        </div>

        <p className="mt-4 border-t border-ink/10 pt-3 text-2xs leading-relaxed text-ink/65">
          {photograph.detail}{" "}
          <a
            href={photograph.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="link-underline"
          >
            {photograph.sourceLabel}
          </a>
          , {t("photoBy", { creator: photograph.creator })}, {t("licensed")}{" "}
          <a
            href={photograph.licenceUrl}
            target="_blank"
            rel="license noreferrer"
            className="link-underline"
          >
            {photograph.licence}
          </a>
          . {photograph.modifications}
        </p>
      </figcaption>
    </figure>
  );
}
