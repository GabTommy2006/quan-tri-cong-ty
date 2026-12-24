"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Loader2, LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getMessages, type Locale } from "@/lib/i18n";
import { logoutAction } from "../actions";

interface LogoutButtonProps {
  compact?: boolean;
  lang: Locale;
}

export function LogoutButton({ compact = false, lang }: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = getMessages(lang);

  function openConfirm() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setIsOpen(true);
  }

  function closeConfirm() {
    if (isPending || isClosing) return;
    setIsClosing(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 180);
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) closeConfirm();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isPending, isClosing]);

  function handleConfirmLogout() {
    startTransition(async () => {
      await logoutAction();
    });
  }

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={openConfirm}
        title={t.nav.signOut}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.97] disabled:opacity-60",
          compact
            ? "border border-slate-200/80 bg-white/90 p-2.5 text-slate-600 hover:border-danger hover:bg-danger hover:text-white dark:border-slate-700 dark:bg-surface-darkCard dark:text-slate-300 dark:hover:border-danger dark:hover:bg-danger dark:hover:text-white"
            : "w-full bg-slate-100 px-3.5 py-2.5 text-xs text-slate-700 hover:bg-danger hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-danger dark:hover:text-white"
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

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-confirm-title"
              className={cn(
                "fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm",
                isClosing
                  ? "animate-modal-backdrop-out"
                  : "animate-modal-backdrop-in"
              )}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && !isPending) {
                  closeConfirm();
                }
              }}
            >
              <div
                className={cn(
                  "surface-card w-full max-w-sm space-y-5 p-6",
                  isClosing
                    ? "animate-modal-card-out"
                    : "animate-modal-card-in"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                      <LogOut className="h-5 w-5" />
                    </div>
                    <h2
                      id="logout-confirm-title"
                      className="text-base font-bold text-slate-950 dark:text-white"
                    >
                      {lang === "en" ? "Sign out?" : "Xác nhận đăng xuất"}
                    </h2>
                  </div>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={closeConfirm}
                    aria-label="Close"
                    className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {lang === "en"
                    ? "Are you sure you want to sign out? Your current session will end and you will need to sign in again."
                    : "Bạn có chắc chắn muốn đăng xuất khỏi hệ thống không? Phiên làm việc hiện tại sẽ kết thúc."}
                </p>

                <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={closeConfirm}
                    className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 active:scale-[0.98] disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {lang === "en" ? "Stay" : "Ở lại"}
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleConfirmLogout}
                    className="inline-flex items-center gap-2 rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-danger-hover active:scale-[0.98] disabled:opacity-60"
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="h-4 w-4" />
                    )}
                    <span>{isPending ? t.nav.signingOut : t.nav.signOut}</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
