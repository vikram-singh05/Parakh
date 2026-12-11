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

  const x = clamp(size / 2 - focusX, Math.min(0, size - backgroundWidth), 0);
  const y = clamp(size / 2 - focusY, Math.min(0, size - backgroundHeight), 0);

  lens.style.backgroundSize = `${backgroundWidth}px ${backgroundHeight}px`;
  lens.style.backgroundPosition = `${x}px ${y}px`;
  lens.style.backgroundRepeat = "no-repeat";
  lens.style.transform = `translate3d(${(point.x / 100) * panel.width}px, ${
    (point.y / 100) * panel.height
  }px, 0) translate(-50%, -50%)`;
}
