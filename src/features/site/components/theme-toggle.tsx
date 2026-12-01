"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";

type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "parakh-theme";
const listeners = new Set<() => void>();

function systemTheme(): ResolvedTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: ResolvedTheme) {
  const root = document.documentElement;

  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", theme === "dark" ? "#0d141d" : "#faf7f1");
  }
}

function readTheme(): ResolvedTheme {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    /* storage can be unavailable in private modes */
  }

  return systemTheme();
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    applyTheme(readTheme());
    listener();
  };

  media.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);

  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getServerTheme(): ResolvedTheme {
  return "light";
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

function fallbackReveal(theme: ResolvedTheme, commit: () => void) {
  if (document.querySelector(".theme-reveal-fallback")) {
    return;
  }

  const overlay = document.createElement("div");

  overlay.className = "theme-reveal-fallback";
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.backgroundColor = theme === "dark" ? "#0d141d" : "#faf7f1";
  // The site-wide Reduce Motion rule shortens transitions, but this sweep is
  // the requested theme effect, so keep its duration.
  overlay.style.setProperty("transition-duration", "700ms", "important");
  document.body.append(overlay);

  void overlay.offsetWidth;
  overlay.style.clipPath = "circle(150% at 100% 0)";

  window.setTimeout(() => {
    commit();
    overlay.style.transition = "opacity 140ms ease";
    overlay.style.opacity = "0";
    window.setTimeout(() => overlay.remove(), 160);
  }, 700);
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-[1.1rem]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
    >
      <circle cx="10" cy="10" r="3.4" />
      <path d="M10 2.6v1.6M10 15.8v1.6M2.6 10h1.6M15.8 10h1.6M4.8 4.8l1.1 1.1M14.1 14.1l1.1 1.1M15.2 4.8l-1.1 1.1M5.9 14.1l-1.1 1.1" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-[1.1rem]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 12.1A6.5 6.5 0 0 1 7.9 4a6.6 6.6 0 1 0 8.1 8.1Z" />
    </svg>
  );
}

export function ThemeToggle() {
  const t = useTranslations("Theme");
  const theme = useSyncExternalStore(subscribe, readTheme, getServerTheme);
  const nextTheme: ResolvedTheme = theme === "dark" ? "light" : "dark";
  const label = t(nextTheme === "dark" ? "switchToDark" : "switchToLight");

  function toggle() {
    const commit = () => {
      try {
        window.localStorage.setItem(STORAGE_KEY, nextTheme);
      } catch {
        /* the choice still applies for this page */
      }

      applyTheme(nextTheme);

      flushSync(() => {
        for (const listener of listeners) {
          listener();
        }
      });
    };

    const transitionDocument = document as ViewTransitionDocument;
    const root = document.documentElement;

    if (transitionDocument.startViewTransition) {
      // Freeze colour transitions for the snapshot so no element is captured
      // halfway between the old and new palette.
      root.classList.add("theme-switching");
      const transition = transitionDocument.startViewTransition(commit);
      void transition.finished
        .catch(() => undefined)
        .finally(() => root.classList.remove("theme-switching"));
    } else {
      fallbackReveal(nextTheme, commit);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="flex size-10 items-center justify-center rounded-full border border-ink/15 bg-surface/60 text-ink/70 transition-colors hover:border-vat/40 hover:text-vat"
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
