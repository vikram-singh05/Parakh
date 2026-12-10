"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { clamp, paintLoupe, type LensMedia, type LensPoint } from "./loupe";

/** One photograph and the glass that shows part of it. */
export type LoupeTarget = {
  panel: RefObject<HTMLDivElement | null>;
  lens: RefObject<HTMLDivElement | null>;
  /** Natural size of the file. Leave it out when the size is known up front. */
  media?: RefObject<LensMedia | null>;
};

type LoupeOptions = {
  targets: LoupeTarget[];
  /** Diameter of the glass in pixels. */
  size: number;
  minZoom: number;
  maxZoom: number;
  startZoom: number;
  step?: number;
  /** Extra keys, for example a grid toggle. Return true when handled. */
  onExtraKey?: (key: string) => boolean;
};

type LoupeState = {
  zoom: number;
  point: LensPoint;
  engaged: boolean;
};

/**
 * The pointer, zoom and keyboard behaviour of a magnifier.
 *
 * The pointer can move faster than the screen, so a move only stores the
 * cursor position and asks for one frame. The frame then paints every lens.
 */
export function useLoupe({
  targets,
  size,
  minZoom,
  maxZoom,
  startZoom,
  step = 0.4,
  onExtraKey,
}: LoupeOptions) {
  const [zoom, setZoom] = useState(startZoom);
  const [engaged, setEngaged] = useState(false);
  const state = useRef<LoupeState>({ zoom: startZoom, point: { x: 50, y: 50 }, engaged: false });
  const frame = useRef<number | null>(null);
  const pending = useRef<{ x: number; y: number; index: number } | null>(null);

  const paint = useCallback(() => {
    for (const target of targets) {
      const panel = target.panel.current;
      if (!panel) continue;

      paintLoupe({
        lens: target.lens.current,
        panel: panel.getBoundingClientRect(),
        media: target.media?.current ?? null,
        point: state.current.point,
        zoom: state.current.zoom,
        size,
      });
    }
  }, [size, targets]);

  const engage = useCallback(() => {
    if (state.current.engaged) return;
    state.current.engaged = true;
    setEngaged(true);
  }, []);

  const flush = useCallback(() => {
    frame.current = null;
    const next = pending.current;
    pending.current = null;
    if (!next) return;

    const panel = targets[next.index]?.panel.current;
    if (!panel) return;

    const rect = panel.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    state.current.point = {
      x: clamp(((next.x - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((next.y - rect.top) / rect.height) * 100, 0, 100),
    };
    paint();
  }, [paint, targets]);

  /** Call from `onPointerMove`. `index` says which photograph is under the pointer. */
  const move = useCallback(
    (event: PointerEvent<HTMLDivElement>, index = 0) => {
      engage();
      pending.current = { x: event.clientX, y: event.clientY, index };

      if (frame.current === null) {
        frame.current = window.requestAnimationFrame(flush);
      }
    },
    [engage, flush],
  );

  const setZoomLevel = useCallback(
    (next: number) => {
      state.current.zoom = clamp(next, minZoom, maxZoom);
      setZoom(state.current.zoom);
      paint();
      engage();
    },
    [engage, maxZoom, minZoom, paint],
  );

  const zoomBy = useCallback(
    (direction: 1 | -1) => {
      setZoomLevel(state.current.zoom + direction * step);
    },
    [setZoomLevel, step],
  );

  const nudge = useCallback(
    (dx: number, dy: number) => {
      const point = state.current.point;
      state.current.point = {
        x: clamp(point.x + dx, 0, 100),
        y: clamp(point.y + dy, 0, 100),
      };
      paint();
    },
    [paint],
  );

  const reset = useCallback(() => {
    state.current.point = { x: 50, y: 50 };
    state.current.zoom = startZoom;
    setZoom(startZoom);
    paint();
    engage();
  }, [engage, paint, startZoom]);

  /** Call from `onKeyDown`. Arrow keys move, +/- zoom, 0 resets. */
  const keyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const amount = event.shiftKey ? 8 : 3;
      let handled = true;

      switch (event.key) {
        case "ArrowLeft":
          nudge(-amount, 0);
          break;
        case "ArrowRight":
          nudge(amount, 0);
          break;
        case "ArrowUp":
          nudge(0, -amount);
          break;
        case "ArrowDown":
          nudge(0, amount);
          break;
        case "+":
        case "=":
          zoomBy(1);
          break;
        case "-":
          zoomBy(-1);
          break;
        case "0":
          reset();
          break;
        default:
          handled = onExtraKey?.(event.key) ?? false;
      }

      if (handled) {
        event.preventDefault();
        engage();
      }
    },
    [engage, nudge, onExtraKey, reset, zoomBy],
  );

  // First paint after mount, and again when the panel or file changes.
  useEffect(() => {
    paint();
  }, [paint]);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => paint());
    for (const target of targets) {
      if (target.panel.current) observer.observe(target.panel.current);
    }

    return () => observer.disconnect();
  }, [paint, targets]);

  useEffect(() => {
    return () => {
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  return {
    zoom,
    engaged,
    move,
    engage,
    zoomBy,
    reset,
    keyDown,
    /** Paint again, for example after a photograph finishes loading. */
    repaint: paint,
  };
}
