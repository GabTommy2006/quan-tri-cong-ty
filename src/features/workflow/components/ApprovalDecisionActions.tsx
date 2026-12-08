"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, X } from "lucide-react";
import {
  approveLeaveRequestAction,
  rejectLeaveRequestAction,
} from "../actions";

interface ApprovalDecisionActionsProps {
  requestId: string;
  stepName?: string;
  onSuccess?: (message: string) => void;
}

export function ApprovalDecisionActions({
  requestId,
  stepName,
  onSuccess,
}: ApprovalDecisionActionsProps) {
  const router = useRouter();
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
          className="flex items-start gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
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
              stepName
                ? `Ghi chú cho bước ${stepName} (không bắt buộc)...`
                : "Ghi chú phê duyệt (không bắt buộc)..."
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-blue-500 disabled:opacity-60"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isPending}
              onClick={handleApprove}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#047857] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>Phê duyệt</span>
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
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FFE4E6] px-5 py-3 text-sm font-semibold text-[#BE123C] transition-all duration-150 hover:bg-[#E11D48] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              <X className="h-4 w-4" />
              <span>Từ chối</span>
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleReject}
          className="space-y-3 rounded-2xl bg-rose-500/[0.06] p-4"
        >
          <label
            htmlFor={`reject-reason-${requestId}`}
            className="block text-sm font-semibold text-rose-950"
          >
            Lý do từ chối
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
            placeholder="Nhập lý do từ chối đơn (tối thiểu 3 ký tự)..."
            className="w-full resize-none rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 disabled:opacity-60"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setErrorMessage(null);
                setMode("DEFAULT");
              }}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-white/70"
            >
              Quay lại
            </button>
            <button
              type="submit"
              disabled={isPending || rejectReason.trim().length < 3}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <span>Xác nhận từ chối</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
