"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getMessages, type Locale } from "@/lib/i18n";
import { cancelLeaveRequestAction } from "../actions";

export function CancelRequestButton({
  requestId,
  lang = "vi",
}: {
  requestId: string;
  lang?: Locale;
}) {
  const router = useRouter();
  const t = getMessages(lang);
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirmCancel() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await cancelLeaveRequestAction(requestId);
      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }
      setIsConfirming(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      {errorMessage ? (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {errorMessage}
        </p>
      ) : null}

      {!isConfirming ? (
        <button
          type="button"
          onClick={() => setIsConfirming(true)}
          className="rounded-xl bg-[#FFE4E6] px-4 py-2 text-xs font-semibold text-[#BE123C] transition-colors hover:bg-[#E11D48] hover:text-white dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-[#E11D48] dark:hover:text-white"
        >
          {t.detail.cancelButton}
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-500/10 px-4 py-2.5 text-xs dark:bg-rose-950/40">
          <span className="font-medium text-rose-900 dark:text-rose-200">
            {t.detail.confirmCancelPrompt}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsConfirming(false)}
              className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.detail.keepButton}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={handleConfirmCancel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              <span>{t.detail.confirmCancelButton}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
