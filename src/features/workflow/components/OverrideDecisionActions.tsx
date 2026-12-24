"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Loader2,
  ShieldAlert,
  X,
} from "lucide-react";
import { getMessages, translateRoleName, type Locale } from "@/lib/i18n";
import {
  overrideApproveLeaveRequestAction,
  overrideRejectLeaveRequestAction,
} from "../actions";

interface SkippedStepPreview {
  id: string;
  stepOrder: number;
  stepName: string;
  approverRole: {
    code: string;
    name: string;
  };
}

interface OverrideDecisionActionsProps {
  requestId: string;
  skippedSteps: SkippedStepPreview[];
  lang?: Locale;
  onSuccess?: (message: string) => void;
}

export function OverrideDecisionActions({
  requestId,
  skippedSteps,
  lang = "vi",
  onSuccess,
}: OverrideDecisionActionsProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [reason, setReason] = useState("");
  const [actionType, setActionType] = useState<"APPROVE" | "REJECT" | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canSubmit = reason.trim().length >= 3 && !isPending;

  function handleAction(type: "APPROVE" | "REJECT") {
    if (reason.trim().length < 3) return;
    setErrorMessage(null);
    setActionType(type);

    startTransition(async () => {
      const result =
        type === "APPROVE"
          ? await overrideApproveLeaveRequestAction({ requestId, reason })
          : await overrideRejectLeaveRequestAction({ requestId, reason });

      setActionType(null);

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      setReason("");
      onSuccess?.(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{t.detail.overrideSkipNotice}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {skippedSteps.map((step) => (
            <span
              key={step.id}
              className="rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:bg-surface-darkCard dark:text-amber-200"
            >
              {t.detail.stepPrefix} {step.stepOrder}:{" "}
              {lang === "en"
                ? translateRoleName(
                    step.approverRole.code,
                    step.approverRole.name,
                    lang
                  )
                : step.stepName}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`override-reason-${requestId}`}
          className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
        >
          {t.detail.overrideReasonLabel}
        </label>
        <textarea
          id={`override-reason-${requestId}`}
          rows={3}
          required
          maxLength={500}
          value={reason}
          disabled={isPending}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t.detail.overrideReasonPlaceholder}
          className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => handleAction("APPROVE")}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-hover hover:shadow-md disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
        >
          {isPending && actionType === "APPROVE" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.approvals.processing}</span>
            </>
          ) : (
            <>
              <Check className="h-4 w-4" />
              <span>{t.detail.overrideApproveButton}</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => handleAction("REJECT")}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-danger-soft px-5 py-3 text-sm font-semibold text-danger-hover transition-all duration-150 hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-45 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-danger dark:hover:text-white sm:flex-none"
        >
          {isPending && actionType === "REJECT" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.approvals.processing}</span>
            </>
          ) : (
            <>
              <X className="h-4 w-4" />
              <span>{t.detail.overrideRejectButton}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
