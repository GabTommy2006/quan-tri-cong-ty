"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cancelLeaveRequestAction } from "../actions";

export function CancelRequestButton({ requestId }: { requestId: string }) {
  const router = useRouter();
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
        <p role="alert" className="text-xs text-rose-600">
          {errorMessage}
        </p>
      ) : null}

      {!isConfirming ? (
        <button
          type="button"
          onClick={() => setIsConfirming(true)}
          className="rounded-xl bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/15"
        >
          Hủy đơn
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs">
          <span className="font-medium text-rose-900">
            Xác nhận hủy đơn này?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsConfirming(false)}
              className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-white/60"
            >
              Không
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
              <span>Đồng ý hủy</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
