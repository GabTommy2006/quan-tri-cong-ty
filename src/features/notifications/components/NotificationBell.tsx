"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { NotificationType } from "@prisma/client";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "../actions";
import { formatRelativeTime, formatUnreadBadge } from "../format-relative";
import type { NotificationItem } from "../server/queries";

interface NotificationBellProps {
  initialItems: NotificationItem[];
  initialUnreadCount: number;
  lang: Locale;
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case "LEAVE_APPROVED":
    case "ADMIN_PROPOSAL_APPROVED":
      return {
        Icon: CheckCircle2,
        className:
          "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400",
      };
    case "LEAVE_REJECTED":
    case "ADMIN_PROPOSAL_REJECTED":
      return {
        Icon: XCircle,
        className:
          "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400",
      };
    case "LEAVE_OVERRIDDEN":
      return {
        Icon: ShieldAlert,
        className:
          "bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400",
      };
    case "ADMIN_PROPOSAL_SUBMITTED":
    case "NEW_APPROVAL_TASK":
    default:
      return {
        Icon: ClipboardCheck,
        className:
          "bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300",
      };
  }
}

export function NotificationBell({
  initialItems,
  initialUnreadCount,
  lang,
}: NotificationBellProps) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>(initialItems);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems(initialItems);
    setUnreadCount(initialUnreadCount);
  }, [initialItems, initialUnreadCount]);

  function openModal() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setIsOpen(true);
  }

  function closeModal() {
    if (isClosing) return;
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
      if (e.key === "Escape") closeModal();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isClosing]);

  function handleClickItem(item: NotificationItem) {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      startTransition(async () => {
        await markNotificationReadAction(item.id);
      });
    }
    closeModal();
    router.push(item.href);
  }

  function handleMarkAllRead() {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    startTransition(async () => {
      await markAllNotificationsReadAction();
    });
  }

  const badge = formatUnreadBadge(unreadCount);
  const visibleItems =
    filter === "UNREAD" ? items.filter((n) => !n.isRead) : items;

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label={lang === "en" ? "Notifications" : "Thông báo"}
        title={lang === "en" ? "Notifications" : "Thông báo nội bộ"}
        className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-600 transition-all duration-150 hover:border-brand hover:bg-brand-soft hover:text-brand active:scale-95 dark:border-slate-700 dark:bg-surface-darkCard dark:text-slate-300 dark:hover:border-teal-500 dark:hover:bg-brand-deep/50 dark:hover:text-teal-300"
      >
        <Bell className="h-4 w-4" />
        {badge ? (
          <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-surface-ink">
            {badge}
          </span>
        ) : null}
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="notifications-modal-title"
              className={cn(
                "fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm",
                isClosing
                  ? "animate-modal-backdrop-out"
                  : "animate-modal-backdrop-in"
              )}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeModal();
              }}
            >
              <div
                className={cn(
                  "surface-card flex max-h-[85vh] w-full max-w-lg flex-col p-6",
                  isClosing
                    ? "animate-modal-card-out"
                    : "animate-modal-card-in"
                )}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2
                          id="notifications-modal-title"
                          className="text-base font-bold text-slate-950 dark:text-white"
                        >
                          {lang === "en" ? "Notifications" : "Thông báo nội bộ"}
                        </h2>
                        {unreadCount > 0 ? (
                          <span className="tabular-nums rounded-full bg-danger/15 px-2 py-0.5 text-[11px] font-bold text-danger dark:bg-rose-950/70 dark:text-rose-300">
                            {unreadCount}{" "}
                            {lang === "en" ? "unread" : "chưa đọc"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    aria-label="Close"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Bộ lọc + Đánh dấu tất cả đã đọc */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-slate-200/80 bg-surface-canvas p-1 dark:border-slate-800 dark:bg-surface-darkCanvas">
                    <button
                      type="button"
                      onClick={() => setFilter("ALL")}
                      className={cn(
                        "rounded-lg px-3 py-1 text-xs font-bold transition-colors",
                        filter === "ALL"
                          ? "bg-surface-ink text-white dark:bg-brand"
                          : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                      )}
                    >
                      {lang === "en" ? "All" : "Tất cả"} ({items.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("UNREAD")}
                      className={cn(
                        "rounded-lg px-3 py-1 text-xs font-bold transition-colors",
                        filter === "UNREAD"
                          ? "bg-surface-ink text-white dark:bg-brand"
                          : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                      )}
                    >
                      {lang === "en" ? "Unread" : "Chưa đọc"} ({unreadCount})
                    </button>
                  </div>

                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft disabled:opacity-50 dark:text-teal-300 dark:hover:bg-brand-deep/40"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>
                        {lang === "en"
                          ? "Mark all read"
                          : "Đọc tất cả"}
                      </span>
                    </button>
                  ) : null}
                </div>

                {/* Danh sách thông báo */}
                <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
                  {visibleItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-6 py-12 text-center dark:border-slate-800">
                      <Bell className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                      <p className="mt-2.5 text-sm font-medium text-slate-400 dark:text-slate-500">
                        {filter === "UNREAD"
                          ? lang === "en"
                            ? "You have no unread notifications."
                            : "Bạn đã đọc hết tất cả thông báo."
                          : lang === "en"
                            ? "No notifications yet."
                            : "Chưa có thông báo nào."}
                      </p>
                    </div>
                  ) : (
                    visibleItems.map((item) => {
                      const { Icon, className } = getNotificationIcon(item.type);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleClickItem(item)}
                          className={cn(
                            "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all hover:border-brand dark:hover:border-teal-500",
                            item.isRead
                              ? "border-slate-200/70 bg-white/70 opacity-80 dark:border-slate-800 dark:bg-surface-darkCanvas/60"
                              : "border-teal-200/90 bg-brand-soft/60 shadow-sm dark:border-brand-deep dark:bg-brand-deep/30"
                          )}
                        >
                          <div
                            className={cn(
                              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                              className
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-slate-950 dark:text-white">
                                {item.title}
                              </p>
                              {!item.isRead ? (
                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand dark:bg-teal-400" />
                              ) : null}
                            </div>
                            <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              {item.message}
                            </p>
                            <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                              {formatRelativeTime(item.createdAt, lang)}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
