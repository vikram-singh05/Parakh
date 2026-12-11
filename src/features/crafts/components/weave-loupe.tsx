"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { useLoupe } from "@/lib/use-loupe";
import type { LensMedia } from "@/lib/loupe";
import type { ReferencePhotograph } from "../reference-photograph";

const LENS_SIZE = 142;

/**
 * The landing page magnifier: one photograph, one round glass. Pointer, zoom
 * and keyboard behaviour come from `useLoupe`; this file draws the frame.
 */
export function WeaveLoupe({ photograph }: { photograph: ReferencePhotograph }) {
  const t = useTranslations("Loupe");
  const panelRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<LensMedia | null>({
    width: photograph.width,
    height: photograph.height,
  });
  const targets = useMemo(() => [{ panel: panelRef, lens: lensRef, media: mediaRef }], []);

  const loupe = useLoupe({
    targets,
    size: LENS_SIZE,
    minZoom: 1.4,
    maxZoom: 5,
    startZoom: 2.4,
  });

  // Warm the cache so the glass does not flash empty on the first move.
  useEffect(() => {
    const image = new window.Image();
    image.src = photograph.loupeSrc;
  }, [photograph.loupeSrc]);

  return (
    <figure className="overflow-hidden rounded-3xl border border-ink/10 bg-surface shadow-[0_40px_80px_-50px_rgba(22,32,46,0.55)]">
      <div
        ref={panelRef}
        className="relative aspect-[4/3] touch-none overflow-hidden bg-ink/5"
        tabIndex={0}
        role="group"
        aria-label={t("groupLabel")}
        aria-describedby="loupe-instructions"
        onPointerMove={(event) => loupe.move(event)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          loupe.move(event);
        }}
        onPointerEnter={loupe.engage}
        onFocus={loupe.engage}
        onKeyDown={loupe.keyDown}
      >
        <Image
          src={photograph.src}
          alt={photograph.alt}
          width={photograph.width}
          height={photograph.height}
          sizes="(min-width: 1024px) 44vw, 100vw"
          quality={70}
          loading="eager"
          className="h-full w-full object-cover"
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3">
          <p className="rounded-full bg-night/80 px-3 py-1.5 text-2xs font-semibold text-cream backdrop-blur-sm">
            {t("reference")}
          </p>
          <p className="rounded-full bg-cream/90 px-3 py-1.5 text-2xs font-medium tabular-nums text-night shadow-sm backdrop-blur-sm">
            {loupe.zoom.toFixed(1)}×
          </p>
        </div>

        <div
          ref={lensRef}
          aria-hidden="true"
          className="loupe-lens pointer-events-none absolute rounded-[1.1rem]"
          style={{
            width: LENS_SIZE,
            height: LENS_SIZE,
            backgroundImage: `url("${photograph.loupeSrc}")`,
          }}
        >
          <div className="size-full rounded-[1.1rem] border-2 border-white/95 shadow-[0_0_0_1px_rgba(22,32,46,0.5),0_16px_40px_-12px_rgba(0,0,0,0.55)]">
            <span className="absolute -left-px -top-px size-3 rounded-tl-[1.1rem] border-l-2 border-t-2 border-white" />
            <span className="absolute -right-px -top-px size-3 rounded-tr-[1.1rem] border-r-2 border-t-2 border-white" />
            <span className="absolute -bottom-px -left-px size-3 rounded-bl-[1.1rem] border-b-2 border-l-2 border-white" />
            <span className="absolute -bottom-px -right-px size-3 rounded-br-[1.1rem] border-b-2 border-r-2 border-white" />
          </div>
        </div>

        <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-night/80 px-3 py-1.5 text-2xs text-cream backdrop-blur-sm">
          {loupe.engaged ? `${loupe.zoom.toFixed(1)}× ${t("title")}` : t("move")}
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
              onClick={() => loupe.zoomBy(-1)}
              aria-label={t("zoomOut")}
              className="flex size-9 items-center justify-center rounded-full text-lg leading-none text-ink/70 transition-colors hover:bg-surface hover:text-ink"
            >
              −
            </button>
            <output
              aria-live="polite"
              className="min-w-10 text-center text-2xs tabular-nums text-ink/70"
            >
              {loupe.zoom.toFixed(1)}×
            </output>
            <button
              type="button"
              onClick={() => loupe.zoomBy(1)}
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
