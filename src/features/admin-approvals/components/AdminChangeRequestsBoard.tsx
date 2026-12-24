"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChangeRequestStatus } from "@prisma/client";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTimeVi } from "@/lib/format";
import { getMessages, translateRoleName, type Locale } from "@/lib/i18n";
import {
  approveAdminChangeAction,
  rejectAdminChangeAction,
} from "../actions";
import type { AdminChangeRequestListItem } from "../server/queries";

interface AdminChangeRequestsBoardProps {
  requests: AdminChangeRequestListItem[];
  isAdmin: boolean;
  lang: Locale;
}

type StatusFilter = "ALL" | ChangeRequestStatus;

export function AdminChangeRequestsBoard({
  requests,
  isAdmin,
  lang,
}: AdminChangeRequestsBoardProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filtered =
    filter === "ALL"
      ? requests
      : requests.filter((r) => r.status === filter);

  const counts = {
    ALL: requests.length,
    PENDING: requests.filter((r) => r.status === ChangeRequestStatus.PENDING).length,
    APPROVED: requests.filter((r) => r.status === ChangeRequestStatus.APPROVED).length,
    REJECTED: requests.filter((r) => r.status === ChangeRequestStatus.REJECTED).length,
  };

  function handleResult(res: { success: boolean; message?: string; error?: string }) {
    if (res.success) {
      setFeedback({ type: "success", text: res.message ?? "OK" });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: res.error ?? "Error" });
    }
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm font-medium shadow-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50/95 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50/95 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
          )}
        >
          <span className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Close"
            className="rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "ALL" as const, label: t.adminApprovals.filters.ALL },
            { key: ChangeRequestStatus.PENDING, label: t.adminApprovals.filters.PENDING },
            { key: ChangeRequestStatus.APPROVED, label: t.adminApprovals.filters.APPROVED },
            { key: ChangeRequestStatus.REJECTED, label: t.adminApprovals.filters.REJECTED },
          ] as const
        ).map((item) => {
          const isSelected = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
                isSelected
                  ? "bg-surface-ink text-white shadow-sm hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
                  : "bg-white/85 text-slate-700 hover:bg-brand-tint hover:text-brand dark:bg-surface-darkCard dark:text-slate-300 dark:hover:bg-brand-deep/50 dark:hover:text-white"
              )}
            >
              <span>{item.label}</span>
              <span
                className={cn(
                  "tabular-nums rounded-full px-2 py-0.5 text-xs",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {counts[item.key]}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Inbox className="h-7 w-7" />
          </div>
          <p className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
            {t.adminApprovals.empty}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <ChangeRequestCard
              key={item.id}
              item={item}
              isAdmin={isAdmin}
              lang={lang}
              onResult={handleResult}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ChangeRequestCard({
  item,
  isAdmin,
  lang,
  onResult,
}: {
  item: AdminChangeRequestListItem;
  isAdmin: boolean;
  lang: Locale;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}) {
  const t = getMessages(lang);
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"DEFAULT" | "REJECTING">("DEFAULT");
  const [isPending, startTransition] = useTransition();

  function handleApprove() {
    startTransition(async () => {
      const res = await approveAdminChangeAction({
        changeRequestId: item.id,
        reviewNote: note.trim() || undefined,
      });
      if (res.success) setNote("");
      onResult(res);
    });
  }

  function handleReject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(async () => {
      const res = await rejectAdminChangeAction({
        changeRequestId: item.id,
        reviewNote: note,
      });
      if (res.success) {
        setNote("");
        setMode("DEFAULT");
      }
      onResult(res);
    });
  }

  const statusBadge =
    item.status === ChangeRequestStatus.PENDING
      ? {
          icon: Clock,
          label: t.adminApprovals.statuses.PENDING,
          className:
            "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
        }
      : item.status === ChangeRequestStatus.APPROVED
        ? {
            icon: CheckCircle2,
            label: t.adminApprovals.statuses.APPROVED,
            className:
              "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
          }
        : {
            icon: XCircle,
            label: t.adminApprovals.statuses.REJECTED,
            className:
              "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
          };

  const StatusIcon = statusBadge.icon;

  return (
    <article className="surface-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:bg-brand-deep/60 dark:text-teal-300">
              {item.changeType}
            </span>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {item.requester.name} (
              {translateRoleName(
                item.requester.role.code,
                item.requester.role.name,
                lang
              )}
              )
            </span>
            <span className="tabular-nums text-xs text-slate-400 dark:text-slate-500">
              · {formatDateTimeVi(item.createdAt)}
            </span>
          </div>
          <p className="text-base font-bold text-slate-950 dark:text-white">
            {item.summary}
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
            statusBadge.className
          )}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          <span>{statusBadge.label}</span>
        </span>
      </div>

      {item.previewAvatarUrl ? (
        <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-surface-canvas/70 p-3 dark:border-slate-800 dark:bg-surface-darkCanvas">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.previewAvatarUrl}
            alt={item.requester.name}
            className="h-16 w-16 rounded-xl border border-white object-cover shadow-sm dark:border-slate-700"
          />
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {lang === "en"
              ? "Proposed profile photo preview"
              : "Ảnh đại diện đề xuất (xem trước trước khi phê duyệt)"}
          </p>
        </div>
      ) : null}

      {item.reviewer ? (
        <div className="rounded-xl bg-surface-canvas px-4 py-2.5 text-xs text-slate-600 dark:bg-surface-darkCanvas dark:text-slate-300">
          <span className="font-semibold">
            {t.adminApprovals.reviewedBy} {item.reviewer.name}
          </span>
          {item.reviewedAt ? ` · ${formatDateTimeVi(item.reviewedAt)}` : ""}
          {item.reviewNote ? ` — "${item.reviewNote}"` : ""}
        </div>
      ) : null}

      {isAdmin && item.status === ChangeRequestStatus.PENDING ? (
        mode === "DEFAULT" ? (
          <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
            <input
              type="text"
              value={note}
              disabled={isPending}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.adminApprovals.notePlaceholder}
              className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500"
            />
            <button
              type="button"
              disabled={isPending}
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-success-hover disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{t.adminApprovals.approveButton}</span>
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setMode("REJECTING")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-danger-soft px-4 py-2 text-xs font-semibold text-danger-hover transition-colors hover:bg-danger hover:text-white disabled:opacity-50 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-danger dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t.adminApprovals.rejectButton}</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleReject}
            className="flex flex-wrap items-center gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800"
          >
            <input
              type="text"
              required
              minLength={3}
              maxLength={300}
              autoFocus
              value={note}
              disabled={isPending}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.adminApprovals.rejectPlaceholder}
              className="min-w-[220px] flex-1 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 disabled:opacity-60 dark:border-rose-900 dark:bg-surface-darkCanvas dark:text-white"
            />
            <button
              type="submit"
              disabled={isPending || note.trim().length < 3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              <span>{t.adminApprovals.confirmReject}</span>
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setMode("DEFAULT")}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.approvals.back}
            </button>
          </form>
        )
      ) : null}
    </article>
  );
}
