"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "parakh-theme";
const THEMES: Theme[] = ["light", "dark", "system"];
const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    /* storage can be unavailable in private modes */
  }

  return "system";
}

function applyTheme(theme: Theme) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && prefersDark);
  const root = document.documentElement;

  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";

  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", dark ? "#0d141d" : "#faf7f1");
  }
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

function getServerTheme(): Theme {
  return "system";
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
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

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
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

function MonitorIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2.8" y="4" width="14.4" height="9.4" rx="1.8" />
      <path d="M7 16.4h6M10 13.4v3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-3.5 text-vat"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

function ThemeIcon({ theme, className }: { theme: Theme; className?: string }) {
  if (theme === "light") {
    return <SunIcon className={className} />;
  }
  if (theme === "dark") {
    return <MoonIcon className={className} />;
  }
  return <MonitorIcon className={className} />;
}

export function ThemeToggle() {
  const t = useTranslations("Theme");
  const menuId = useId();
  const theme = useSyncExternalStore(subscribe, readTheme, getServerTheme);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(next: Theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* the preference still applies for this page */
    }

    applyTheme(next);
    setOpen(false);

    for (const listener of listeners) {
      listener();
    }
  }

  return (
    <div ref={container} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t("label")}: ${t(theme)}`}
        title={`${t("label")}: ${t(theme)}`}
        className="flex size-10 items-center justify-center rounded-full border border-ink/15 bg-surface/60 text-ink/70 transition-colors hover:border-vat/40 hover:text-vat"
      >
        <ThemeIcon theme={theme} className="size-[1.1rem]" />
      </button>

      {open ? (
        <div
          id={menuId}
          role="group"
          aria-label={t("label")}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-44 rounded-2xl border border-ink/10 bg-paper p-1.5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)]"
        >
          <p className="px-3 pb-1.5 pt-1 text-2xs font-semibold uppercase tracking-[0.14em] text-ink/65">
            {t("label")}
          </p>
          {THEMES.map((option) => {
            const active = theme === option;

            return (
              <button
                key={option}
                type="button"
                onClick={() => choose(option)}
                aria-pressed={active}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? "bg-ink/10 font-medium text-ink"
                    : "text-ink/70 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ThemeIcon theme={option} className="size-4" />
                  {t(option)}
                </span>
                {active ? <CheckIcon /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
