"use client";

import Image from "next/image";
import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import type { ReferencePhotograph } from "../reference-photograph";

type Point = { x: number; y: number };

const MIN_ZOOM = 1.4;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.4;
const START_ZOOM = 2.4;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function WeaveLoupe({ photograph }: { photograph: ReferencePhotograph }) {
  const t = useTranslations("Loupe");
  const [point, setPoint] = useState<Point>({ x: 50, y: 50 });
  const [zoom, setZoom] = useState(START_ZOOM);
  const [engaged, setEngaged] = useState(false);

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
      case "0":
        setPoint({ x: 50, y: 50 });
        setZoom(START_ZOOM);
        break;
      default:
        handled = false;
    }

    if (handled) {
      event.preventDefault();
      setEngaged(true);
    }
  }

  const lensStyle: CSSProperties = {
    width: 132,
    height: 132,
    left: `${point.x}%`,
    top: `${point.y}%`,
    transform: "translate(-50%, -50%)",
    backgroundImage: engaged ? `url("${photograph.loupeSrc}")` : undefined,
    backgroundSize: `${zoom * 100}% auto`,
    backgroundPosition: `${point.x}% ${point.y}%`,
  };

  return (
    <figure className="border border-ink/20 bg-white/30">
      <div className="flex items-baseline justify-between gap-4 border-b border-ink/15 px-3 py-2">
        <p className="text-2xs font-semibold text-ink">{t("reference")}</p>
        <p className="text-2xs text-ink/65">{t("title")}</p>
      </div>

      <div
        className="relative aspect-[4/3] touch-none overflow-hidden bg-ink/5"
        tabIndex={0}
        role="group"
        aria-label={t("groupLabel")}
        aria-describedby="loupe-instructions"
        onPointerMove={moveLens}
        onPointerDown={moveLens}
        onPointerEnter={() => setEngaged(true)}
        onFocus={() => setEngaged(true)}
        onKeyDown={handleKeyDown}
      >
        <Image
          src={photograph.src}
          alt={photograph.alt}
          width={photograph.width}
          height={photograph.height}
          sizes="(min-width: 1024px) 38vw, 100vw"
          quality={70}
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border-2 border-paper shadow-[0_0_0_1px_rgba(23,32,42,0.55)]"
          style={lensStyle}
        />
        <p className="pointer-events-none absolute bottom-3 left-3 bg-ink/85 px-2 py-1 text-2xs text-paper">
          {engaged ? `${zoom.toFixed(1)}×` : t("move")}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 px-3 py-2">
        <p id="loupe-instructions" className="max-w-xs text-2xs leading-relaxed text-ink/65">
          {t("instructions")}
        </p>
        <div className="flex items-center gap-1">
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
        </div>
      </div>

      <figcaption className="space-y-1.5 border-t border-ink/15 px-3 py-3 text-2xs leading-relaxed text-ink/65">
        <p>{photograph.detail}</p>
        <p>
          <a
            href={photograph.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
          >
            {photograph.sourceLabel}
          </a>
          , {t("photoBy", { creator: photograph.creator })}, {t("licensed")}{" "}
          <a
            href={photograph.licenceUrl}
            target="_blank"
            rel="license noreferrer"
            className="underline decoration-ink/30 underline-offset-2 hover:text-vat"
          >
            {photograph.licence}
          </a>
          . {photograph.modifications}
        </p>
      </figcaption>
    </figure>
  );
}
