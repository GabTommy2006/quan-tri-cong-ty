"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "../actions";

interface LogoutButtonProps {
  compact?: boolean;
}

export function LogoutButton({ compact = false }: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition();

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
      title="Đăng xuất"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 disabled:opacity-60",
        compact
          ? "border border-slate-200/80 bg-white/90 p-2.5 text-slate-600 hover:border-[#E11D48] hover:bg-[#E11D48] hover:text-white"
          : "w-full bg-[#F1F5F9] px-3.5 py-2.5 text-xs text-slate-700 hover:bg-[#E11D48] hover:text-white"
      )}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      {!compact ? <span>{isPending ? "Đang đăng xuất..." : "Đăng xuất"}</span> : null}
    </button>
  );
}
