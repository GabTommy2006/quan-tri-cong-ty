"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { LeaveType } from "@prisma/client";
import { AlertCircle, Loader2, Pencil, Save, X } from "lucide-react";
import { getMessages, type Locale } from "@/lib/i18n";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { VietnameseDatePicker } from "@/components/ui/VietnameseDatePicker";
import { updateLeaveRequestAction } from "../actions";
import { calculateWorkingDays } from "../schemas";

interface EditLeaveRequestButtonProps {
  requestId: string;
  initialLeaveType: LeaveType;
  initialStartDateIso: string;
  initialEndDateIso: string;
  initialReason: string;
  lang: Locale;
}

const LEAVE_TYPE_ORDER: LeaveType[] = [
  LeaveType.ANNUAL,
  LeaveType.PERSONAL,
  LeaveType.SICK,
  LeaveType.UNPAID,
];

export function EditLeaveRequestButton({
  requestId,
  initialLeaveType,
  initialStartDateIso,
  initialEndDateIso,
  initialReason,
  lang,
}: EditLeaveRequestButtonProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [isOpen, setIsOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<LeaveType>(initialLeaveType);
  const [startDate, setStartDate] = useState(initialStartDateIso);
  const [endDate, setEndDate] = useState(initialEndDateIso);
  const [reason, setReason] = useState(initialReason);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) setIsOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending]);

  const workingDays = useMemo(
    () => calculateWorkingDays(startDate, endDate).totalDays,
    [startDate, endDate]
  );

  function openModal() {
    setLeaveType(initialLeaveType);
    setStartDate(initialStartDateIso);
    setEndDate(initialEndDateIso);
    setReason(initialReason);
    setErrorMessage(null);
    setIsOpen(true);
  }

  function handleStartDateChange(nextStart: string) {
    setStartDate(nextStart);
    if (endDate && nextStart > endDate) {
      setEndDate(nextStart);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const res = await updateLeaveRequestAction(requestId, {
        leaveType,
        startDate,
        endDate,
        reason,
      });

      if (!res.success) {
        setErrorMessage(res.error);
        return;
      }

      setIsOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
      >
        <Pencil className="h-4 w-4" />
        <span>{t.detail.editButton}</span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && !isPending) {
                  setIsOpen(false);
                }
              }}
            >
              <div className="surface-card max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 sm:p-7">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                      <Pencil className="h-4 w-4" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                      {t.detail.editModalTitle}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setIsOpen(false)}
                    aria-label="Close"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {errorMessage ? (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>{errorMessage}</span>
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.newRequest.leaveTypeHeading}
                    </label>
                    <CustomSelect
                      value={leaveType}
                      disabled={isPending}
                      ariaLabel={t.newRequest.leaveTypeHeading}
                      onChange={(val) => setLeaveType(val as LeaveType)}
                      options={LEAVE_TYPE_ORDER.map((lt) => ({
                        value: lt,
                        label: t.leaveTypes[lt],
                      }))}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit-req-start"
                        className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                      >
                        {t.newRequest.fromDate}
                      </label>
                      <VietnameseDatePicker
                        id="edit-req-start"
                        value={startDate}
                        disabled={isPending}
                        compact
                        lang={lang}
                        onChange={handleStartDateChange}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit-req-end"
                        className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                      >
                        {t.newRequest.toDate}
                      </label>
                      <VietnameseDatePicker
                        id="edit-req-end"
                        value={endDate}
                        min={startDate}
                        disabled={isPending}
                        compact
                        lang={lang}
                        onChange={setEndDate}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-surface-canvas px-4 py-2.5 text-xs dark:bg-surface-darkCanvas">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">
                      {t.newRequest.workingDaysLabel}
                    </span>
                    <span className="tabular-nums text-sm font-extrabold text-brand dark:text-teal-300">
                      {workingDays} {t.requests.daysUnit}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.newRequest.reasonHeading}
                    </label>
                    <textarea
                      rows={4}
                      required
                      minLength={5}
                      maxLength={1000}
                      value={reason}
                      disabled={isPending}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setIsOpen(false)}
                      className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {t.newRequest.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={isPending || workingDays <= 0}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      <span>{t.detail.saveEditButton}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
