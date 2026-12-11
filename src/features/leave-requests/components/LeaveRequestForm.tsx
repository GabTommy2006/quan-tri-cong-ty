"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LeaveType } from "@prisma/client";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  HeartPulse,
  Loader2,
  Send,
  UserRound,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateVi } from "@/lib/format";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import { VietnameseDatePicker } from "@/components/ui/VietnameseDatePicker";
import type { UserWithOrgContext } from "@/features/organization/types";
import type { WorkflowStepWithRole } from "@/features/workflow/types";
import { createLeaveRequestAction } from "../actions";

interface LeaveRequestFormProps {
  currentUser: Pick<UserWithOrgContext, "name" | "employeeCode"> & {
    department: Pick<UserWithOrgContext["department"], "code" | "name">;
  };
  workflowSteps: WorkflowStepWithRole[];
  defaultDateIso: string;
  lang?: Locale;
}

const LEAVE_CARDS: {
  type: LeaveType;
  icon: typeof CalendarCheck2;
}[] = [
  { type: "ANNUAL", icon: CalendarCheck2 },
  { type: "PERSONAL", icon: UserRound },
  { type: "SICK", icon: HeartPulse },
  { type: "UNPAID", icon: Wallet },
];

const QUICK_DURATIONS = [1, 2, 3, 5];

function addWorkingDaysToIso(startIso: string, workingDaysCount: number): string {
  const cursor = new Date(`${startIso}T00:00:00.000Z`);
  if (Number.isNaN(cursor.getTime())) return startIso;

  let counted = 0;
  while (counted < workingDaysCount) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      counted++;
      if (counted === workingDaysCount) {
        break;
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return cursor.toISOString().slice(0, 10);
}

function countWorkingDays(startIso: string, endIso: string): number | null {
  if (!startIso || !endIso) return null;
  const start = new Date(`${startIso}T00:00:00.000Z`);
  const end = new Date(`${endIso}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return null;
  }

  let workingDays = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      workingDays++;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return workingDays;
}

export function LeaveRequestForm({
  currentUser,
  workflowSteps,
  defaultDateIso,
  lang = "vi",
}: LeaveRequestFormProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [isPending, startTransition] = useTransition();

  const [leaveType, setLeaveType] = useState<LeaveType>("ANNUAL");
  const [startDate, setStartDate] = useState<string>(defaultDateIso);
  const [endDate, setEndDate] = useState<string>(defaultDateIso);
  const [reason, setReason] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const computedDays = useMemo(
    () => countWorkingDays(startDate, endDate),
    [startDate, endDate]
  );

  function handleStartDateChange(nextStart: string) {
    setStartDate(nextStart);
    if (endDate && nextStart > endDate) {
      setEndDate(nextStart);
    }
  }

  function handleQuickDuration(days: number) {
    const baseStart = startDate || defaultDateIso;
    setStartDate(baseStart);
    setEndDate(addWorkingDaysToIso(baseStart, days));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createLeaveRequestAction({
        leaveType,
        startDate,
        endDate,
        reason,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      if (result.data?.requestId) {
        router.push(`/requests/${result.data.requestId}`);
      } else {
        router.push("/requests");
      }
    });
  }

  return (
    <div className="grid items-start gap-7 xl:grid-cols-[1.45fr_1fr]">
      <form
        onSubmit={handleSubmit}
        className="surface-card space-y-8 p-7 sm:p-9"
      >
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[15px] text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="space-y-3.5">
          <span className="block text-base font-bold text-slate-900 dark:text-white">
            {t.newRequest.leaveTypeHeading}
          </span>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {LEAVE_CARDS.map((item) => {
              const Icon = item.icon;
              const isSelected = leaveType === item.type;

              return (
                <button
                  key={item.type}
                  type="button"
                  disabled={isPending}
                  onClick={() => setLeaveType(item.type)}
                  className={cn(
                    "flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all",
                    isSelected
                      ? "border-[#0F766E] bg-teal-50/60 shadow-sm dark:border-teal-500 dark:bg-[#134E4A]/40"
                      : "border-slate-200/80 bg-white/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-[#111110]/60 dark:hover:border-slate-700 dark:hover:bg-[#21211F]"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                      isSelected
                        ? "bg-[#0F766E] text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold text-slate-950 dark:text-white">
                      {t.leaveTypes[item.type]}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {t.newRequest.leaveSubtitles[item.type]}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {t.newRequest.dateHeading}
            </span>

            <div className="flex items-center gap-1.5">
              {QUICK_DURATIONS.map((days) => {
                const isMatched = computedDays === days;
                return (
                  <button
                    key={days}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleQuickDuration(days)}
                    className={cn(
                      "tabular-nums rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      isMatched
                        ? "bg-[#18181B] text-white hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
                        : "bg-slate-100 text-slate-600 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-[#134E4A]/60 dark:hover:text-white"
                    )}
                  >
                    {days} {t.requests.daysUnit}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="startDate"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                {t.newRequest.fromDate}
              </label>
              <VietnameseDatePicker
                id="startDate"
                value={startDate}
                disabled={isPending}
                lang={lang}
                onChange={handleStartDateChange}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="endDate"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                {t.newRequest.toDate}
              </label>
              <VietnameseDatePicker
                id="endDate"
                value={endDate}
                min={startDate}
                disabled={isPending}
                lang={lang}
                onChange={setEndDate}
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <label
            htmlFor="reason"
            className="block text-base font-bold text-slate-900 dark:text-white"
          >
            {t.newRequest.reasonHeading}
          </label>

          <div className="flex flex-wrap gap-2">
            {t.newRequest.templates.map((tpl, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isPending}
                onClick={() => setReason(tpl)}
                className="rounded-lg border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-[#0F766E] hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:bg-[#134E4A]/60 dark:hover:text-white"
              >
                {t.newRequest.templatePrefix} {idx + 1}: {tpl.slice(0, 26)}...
              </button>
            ))}
          </div>

          <textarea
            id="reason"
            rows={5}
            required
            maxLength={1000}
            value={reason}
            disabled={isPending}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t.newRequest.reasonPlaceholder}
            className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#0F766E] disabled:opacity-60 dark:border-slate-700 dark:bg-[#111110] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 pt-6 dark:border-slate-800">
          <Link
            href="/requests"
            className="rounded-xl px-5 py-3 text-[15px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {t.newRequest.cancel}
          </Link>

          <button
            type="submit"
            disabled={isPending || computedDays === null || computedDays === 0}
            className="inline-flex items-center gap-2.5 rounded-xl bg-[#18181B] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#0F766E] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
          >
            {isPending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{t.newRequest.submitting}</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>{t.newRequest.submit}</span>
              </>
            )}
          </button>
        </div>
      </form>

      <aside className="surface-card space-y-6 p-7 sm:p-8 xl:sticky xl:top-10">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-5 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {t.newRequest.workingDaysLabel}
            </p>
            <p className="tabular-nums mt-1 text-4xl font-extrabold tracking-tight text-[#0F766E] dark:text-teal-400">
              {computedDays !== null && computedDays > 0
                ? `${computedDays} ${t.requests.daysUnit}`
                : `0 ${t.requests.daysUnit}`}
            </p>
          </div>
          <span className="rounded-xl bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-700 dark:bg-[#134E4A]/50 dark:text-teal-300">
            {t.leaveTypes[leaveType]}
          </span>
        </div>

        <dl className="divide-y divide-slate-200/70 text-[15px] dark:divide-slate-800">
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.newRequest.requesterLabel}
            </dt>
            <dd className="font-bold text-slate-950 dark:text-white">
              {currentUser.name}
            </dd>
          </div>

          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.newRequest.employeeCodeLabel}
            </dt>
            <dd className="tabular-nums font-semibold text-slate-800 dark:text-slate-200">
              {currentUser.employeeCode}
            </dd>
          </div>

          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.newRequest.departmentLabel}
            </dt>
            <dd className="font-semibold text-slate-800 dark:text-slate-200">
              {translateDepartmentName(
                currentUser.department.code,
                currentUser.department.name,
                lang
              )}
            </dd>
          </div>

          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.newRequest.scheduleLabel}
            </dt>
            <dd className="tabular-nums font-semibold text-slate-900 dark:text-white">
              {startDate && endDate && computedDays !== null
                ? computedDays === 1
                  ? formatDateVi(`${startDate}T00:00:00.000Z`)
                  : `${formatDateVi(`${startDate}T00:00:00.000Z`)} → ${formatDateVi(`${endDate}T00:00:00.000Z`)}`
                : t.newRequest.notSelected}
            </dd>
          </div>
        </dl>

        {workflowSteps.length > 0 ? (
          <div className="border-t border-slate-200/70 pt-5 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {t.newRequest.flowLabel}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {workflowSteps.map((step, index) => (
                <div key={step.id} className="flex items-center gap-2">
                  <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {translateRoleName(
                      step.approverRole.code,
                      step.approverRole.name,
                      lang
                    )}
                  </span>
                  {index < workflowSteps.length - 1 ? (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
