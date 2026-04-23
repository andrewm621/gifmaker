"use client";

import { useEffect, useState, useCallback } from "react";
import { Sun, Moon, Monitor } from "lucide-react";

type ThemePreference = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  const stored = localStorage.getItem("theme");
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  return "system";
}

function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === "system") return getSystemTheme();
  return pref;
}

const CYCLE: Record<ThemePreference, ThemePreference> = {
  light: "dark",
  dark: "system",
  system: "light",
};

const TITLES: Record<ThemePreference, string> = {
  light: "Light mode — click for dark",
  dark: "Dark mode — click for system",
  system: "System mode — click for light",
};

const ICONS: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

export function ThemeToggle() {
  const [preference, setPreference] = useState<ThemePreference>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const pref = getStoredPreference();
    setPreference(pref);
    setResolved(resolveTheme(pref));
    setMounted(true);
  }, []);

  // Apply .dark class whenever resolved theme changes
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("dark", resolved === "dark");
  }, [resolved, mounted]);

  // Listen for OS theme changes when preference is "system"
  useEffect(() => {
    if (!mounted || preference !== "system") return;

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      setResolved(e.matches ? "dark" : "light");
    };
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [preference, mounted]);

  const cycle = useCallback(() => {
    const next = CYCLE[preference];
    setPreference(next);
    setResolved(resolveTheme(next));
    localStorage.setItem("theme", next);
  }, [preference]);

  // Avoid hydration mismatch — render nothing until mounted
  if (!mounted) return <div className="w-8 h-8" />;

  const Icon = ICONS[preference];

  return (
    <button
      onClick={cycle}
      className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors"
      title={TITLES[preference]}
      aria-label={TITLES[preference]}
    >
      <Icon size={18} />
    </button>
  );
}
