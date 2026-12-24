"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LANG_COOKIE_NAME,
  THEME_COOKIE_NAME,
  type Locale,
  type ThemeMode,
} from "@/lib/i18n";

interface PreferencesToggleProps {
  initialTheme: ThemeMode;
  initialLang: Locale;
}

function VietnamFlagIcon() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-3 w-4 shrink-0 rounded-[2px]"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#DA251D" />
      <polygon
        points="12,3.2 13.4,7.4 17.8,7.4 14.2,10 15.6,14.2 12,11.6 8.4,14.2 9.8,10 6.2,7.4 10.6,7.4"
        fill="#FFFF00"
      />
    </svg>
  );
}

function UkFlagIcon() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-3 w-4 shrink-0 rounded-[2px]"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#012169" />
      <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="3.2" />
      <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.8" />
      <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.8" />
    </svg>
  );
}

export function PreferencesToggle({
  initialTheme,
  initialLang,
}: PreferencesToggleProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [lang, setLang] = useState<Locale>(initialLang);
  const [isPending, startTransition] = useTransition();

  function handleToggleTheme() {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.cookie = `${THEME_COOKIE_NAME}=${nextTheme}; path=/; max-age=31536000; samesite=lax`;
  }

  function handleToggleLang(nextLang: Locale) {
    if (nextLang === lang) return;
    setLang(nextLang);
    document.cookie = `${LANG_COOKIE_NAME}=${nextLang}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      {/* Nút Sáng / Tối */}
      <button
        type="button"
        onClick={handleToggleTheme}
        aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-all hover:border-brand hover:bg-brand-tint hover:text-brand dark:border-slate-700 dark:bg-surface-darkCard dark:text-slate-200 dark:hover:border-brand-accent dark:hover:bg-brand-deep/50 dark:hover:text-white"
      >
        {theme === "dark" ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </button>

      {/* Nút chuyển VI / EN kèm cờ SVG */}
      <div
        role="group"
        aria-label="Language"
        className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold dark:border-slate-700 dark:bg-surface-darkCard"
      >
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleToggleLang("vi")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors",
            lang === "vi"
              ? "bg-surface-ink text-white dark:bg-brand"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          )}
        >
          <VietnamFlagIcon />
          <span>VI</span>
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleToggleLang("en")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors",
            lang === "en"
              ? "bg-surface-ink text-white dark:bg-brand"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          )}
        >
          <UkFlagIcon />
          <span>EN</span>
        </button>
      </div>
    </div>
  );
}
