"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

type Theme = "light" | "dark";

export default function ThemeToggle({ lang }: { lang: Lang }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  // the inline script in layout.tsx already set data-theme; just read it back
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("kharot.theme", next);
    } catch {
      /* private mode: the choice just lasts for this visit */
    }
  }

  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t(lang, dark ? "themeLight" : "themeDark")}
      title={t(lang, dark ? "themeLight" : "themeDark")}
      className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-page text-ink hover:bg-soft"
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <>
            <circle cx="10" cy="10" r="3.5" />
            <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" />
          </>
        ) : (
          <path d="M16.5 11.5A7 7 0 1 1 8.5 3.5a5.5 5.5 0 0 0 8 8Z" />
        )}
      </svg>
    </button>
  );
}
