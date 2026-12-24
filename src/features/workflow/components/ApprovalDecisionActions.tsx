"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, X } from "lucide-react";
import { getMessages, type Locale } from "@/lib/i18n";
import {
  approveLeaveRequestAction,
  rejectLeaveRequestAction,
} from "../actions";

interface ApprovalDecisionActionsProps {
  requestId: string;
  stepName?: string;
  lang?: Locale;
  onSuccess?: (message: string) => void;
}

export function ApprovalDecisionActions({
  requestId,
  stepName,
  lang = "vi",
  onSuccess,
}: ApprovalDecisionActionsProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [mode, setMode] = useState<"DEFAULT" | "REJECTING">("DEFAULT");
  const [approveComment, setApproveComment] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleApprove() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await approveLeaveRequestAction({
        requestId,
        comment: approveComment.trim() || undefined,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      setApproveComment("");
      onSuccess?.(result.message);
      router.refresh();
    });
  }

  function handleReject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await rejectLeaveRequestAction({
        requestId,
        reason: rejectReason,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      setRejectReason("");
      setMode("DEFAULT");
      onSuccess?.(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {mode === "DEFAULT" ? (
        <div className="space-y-3">
          <input
            type="text"
            value={approveComment}
            disabled={isPending}
            maxLength={500}
            onChange={(e) => setApproveComment(e.target.value)}
            placeholder={
              lang === "vi" && stepName
                ? `Ghi chú cho bước ${stepName} (không bắt buộc)...`
                : t.approvals.approvePlaceholder
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isPending}
              onClick={handleApprove}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-success px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-success-hover hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.approvals.processing}</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>{t.approvals.approveButton}</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setErrorMessage(null);
                setMode("REJECTING");
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-danger-soft px-5 py-3 text-sm font-semibold text-danger-hover transition-all duration-150 hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-danger dark:hover:text-white sm:flex-none"
            >
              <X className="h-4 w-4" />
              <span>{t.approvals.rejectButton}</span>
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleReject}
          className="space-y-3 rounded-2xl bg-rose-500/[0.06] p-4 dark:bg-rose-950/30"
        >
          <label
            htmlFor={`reject-reason-${requestId}`}
            className="block text-sm font-semibold text-rose-950 dark:text-rose-200"
          >
            {t.approvals.rejectReasonLabel}
          </label>
          <textarea
            id={`reject-reason-${requestId}`}
            rows={3}
            required
            autoFocus
            maxLength={500}
            value={rejectReason}
            disabled={isPending}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder={t.approvals.rejectReasonPlaceholder}
            className="w-full resize-none rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 disabled:opacity-60 dark:border-rose-900 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setErrorMessage(null);
                setMode("DEFAULT");
              }}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.approvals.back}
            </button>
            <button
              type="submit"
              disabled={isPending || rejectReason.trim().length < 3}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.approvals.sending}</span>
                </>
              ) : (
                <span>{t.approvals.confirmReject}</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
