export type LensPoint = { x: number; y: number };
export type LensMedia = { width: number; height: number };

type PaintLoupeInput = {
  lens: HTMLDivElement | null;
  panel: DOMRect;
  media: LensMedia | null;
  point: LensPoint;
  zoom: number;
  size: number;
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Paints a loupe so it magnifies the photograph under the pointer.
 *
 * `background-size` percentages are relative to the lens box, not the
 * photograph panel, so the covered rectangle has to be calculated in pixels.
 * Photographs are drawn with `object-fit: cover`, which crops the file when
 * its aspect ratio differs from the panel; the same crop is applied to the
 * lens background so the point under the pointer stays under the glass.
 */
export function paintLoupe({ lens, panel, media, point, zoom, size }: PaintLoupeInput) {
  if (!lens || panel.width <= 0 || panel.height <= 0) return;

  const panelAspect = panel.width / panel.height;
  const mediaAspect =
    media && media.width > 0 && media.height > 0 ? media.width / media.height : panelAspect;

  const coverWidth = mediaAspect >= panelAspect ? panel.height * mediaAspect : panel.width;
  const coverHeight = coverWidth / mediaAspect;
  const offsetX = (panel.width - coverWidth) / 2;
  const offsetY = (panel.height - coverHeight) / 2;

  const backgroundWidth = coverWidth * zoom;
  const backgroundHeight = coverHeight * zoom;
  const focusX = ((point.x / 100) * panel.width - offsetX) * zoom;
  const focusY = ((point.y / 100) * panel.height - offsetY) * zoom;

  // Clamp so the glass never shows past the photograph edge. Near the border
  // the lens is half clipped by the panel anyway.
  const x = clamp(size / 2 - focusX, Math.min(0, size - backgroundWidth), 0);
  const y = clamp(size / 2 - focusY, Math.min(0, size - backgroundHeight), 0);

  lens.style.backgroundSize = `${backgroundWidth}px ${backgroundHeight}px`;
  lens.style.backgroundPosition = `${x}px ${y}px`;
  lens.style.backgroundRepeat = "no-repeat";
  lens.style.transform = `translate3d(${(point.x / 100) * panel.width}px, ${
    (point.y / 100) * panel.height
  }px, 0) translate(-50%, -50%)`;
}
