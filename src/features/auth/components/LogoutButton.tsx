"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { getMessages, type Locale } from "@/lib/i18n";
import { logoutAction } from "../actions";

interface LogoutButtonProps {
  compact?: boolean;
  lang: Locale;
}

export function LogoutButton({ compact = false, lang }: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition();
  const t = getMessages(lang);

  function handleLogout() {
    startTransition(async () => {
      await logoutAction();
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleLogout}
      title={t.nav.signOut}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 disabled:opacity-60",
        compact
          ? "border border-slate-200/80 bg-white/90 p-2.5 text-slate-600 hover:border-[#E11D48] hover:bg-[#E11D48] hover:text-white dark:border-slate-700 dark:bg-[#191918] dark:text-slate-300 dark:hover:border-[#E11D48] dark:hover:bg-[#E11D48] dark:hover:text-white"
          : "w-full bg-[#F1F5F9] px-3.5 py-2.5 text-xs text-slate-700 hover:bg-[#E11D48] hover:text-white dark:bg-[#1E293B] dark:text-slate-200 dark:hover:bg-[#E11D48] dark:hover:text-white"
      )}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      {!compact ? (
        <span>{isPending ? t.nav.signingOut : t.nav.signOut}</span>
      ) : null}
    </button>
  );
}
