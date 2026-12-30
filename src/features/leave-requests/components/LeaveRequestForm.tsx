"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LeaveType } from "@prisma/client";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  Eraser,
  HeartPulse,
  Info,
  Loader2,
  Send,
  Sparkles,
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
import {
  checkAnnualQuotaOverflow,
  type AnnualLeaveQuotaSummary,
} from "../quota";
import { createLeaveRequestAction } from "../actions";

interface LeaveRequestFormProps {
  currentUser: Pick<UserWithOrgContext, "name" | "employeeCode"> & {
    department: Pick<UserWithOrgContext["department"], "code" | "name">;
  };
  workflowSteps: WorkflowStepWithRole[];
  workflowVersion?: number;
  annualQuota?: AnnualLeaveQuotaSummary;
  defaultDateIso: string;
  initialValues?: {
    leaveType?: LeaveType;
    startDate?: string;
    endDate?: string;
    reason?: string;
  };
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

interface ReasonSuggestion {
  label: string;
  text: string;
}

const CONTEXTUAL_SUGGESTIONS: Record<
  Locale,
  Record<LeaveType, ReasonSuggestion[]>
> = {
  vi: {
    ANNUAL: [
      {
        label: "Về quê thăm gia đình",
        text: "Em xin phép nghỉ phép năm để về quê thăm gia đình. Các công việc đang phụ trách em đã sắp xếp và bàn giao trước khi nghỉ.",
      },
      {
        label: "Nghỉ ngơi / du lịch",
        text: "Em xin nghỉ phép năm theo kế hoạch cá nhân để nghỉ ngơi cùng gia đình. Em sẽ hoàn thành các đầu việc cần thiết trước ngày nghỉ.",
      },
      {
        label: "Việc gia đình",
        text: "Em xin sử dụng ngày phép năm để giải quyết công việc gia đình. Trong thời gian nghỉ nếu có việc gấp anh/chị có thể liên hệ qua điện thoại.",
      },
    ],
    PERSONAL: [
      {
        label: "Giấy tờ hành chính",
        text: "Em xin phép nghỉ việc riêng để đi làm thủ tục giấy tờ hành chính trong giờ làm việc.",
      },
      {
        label: "Việc đột xuất gia đình",
        text: "Gia đình em có việc đột xuất cần xử lý trực tiếp, em xin phép nghỉ để giải quyết và sẽ chủ động cập nhật tiến độ công việc.",
      },
      {
        label: "Dự lễ cưới / hiếu hỉ",
        text: "Em xin phép nghỉ việc riêng để tham dự lễ cưới / việc hiếu hỉ của người thân trong gia đình.",
      },
    ],
    SICK: [
      {
        label: "Khám bệnh theo lịch",
        text: "Em xin phép nghỉ để đi khám bệnh theo lịch hẹn của bác sĩ. Em sẽ bổ sung giấy khám nếu phòng nhân sự cần.",
      },
      {
        label: "Sức khỏe không đảm bảo",
        text: "Hiện sức khỏe em không đảm bảo (sốt/mệt mỏi), em xin phép nghỉ để nghỉ ngơi và hồi phục sớm trở lại làm việc.",
      },
      {
        label: "Chăm sóc người thân ốm",
        text: "Người thân trong gia đình em đang bị ốm cần người chăm sóc, em xin phép nghỉ để hỗ trợ gia đình.",
      },
    ],
    UNPAID: [
      {
        label: "Nghỉ dài ngày có kế hoạch",
        text: "Em xin phép nghỉ không lương theo kế hoạch cá nhân dài ngày. Em đã lên phương án bàn giao chi tiết công việc trong thời gian vắng mặt.",
      },
      {
        label: "Xử lý công việc cá nhân",
        text: "Em cần thời gian xử lý công việc cá nhân quan trọng nên xin phép nghỉ không lương và cam kết bàn giao đầy đủ trước khi nghỉ.",
      },
    ],
  },
  en: {
    ANNUAL: [
      {
        label: "Family visit",
        text: "I would like to take annual leave to visit my family. All ongoing tasks have been organized and handed over prior to my leave.",
      },
      {
        label: "Rest / vacation",
        text: "I am requesting planned annual leave for personal rest and travel. I will wrap up pending deliverables before leaving.",
      },
      {
        label: "Family matters",
        text: "I would like to use my annual leave to attend to family matters. I can be reached by phone for urgent issues.",
      },
    ],
    PERSONAL: [
      {
        label: "Administrative paperwork",
        text: "I am requesting personal leave to complete official administrative paperwork during business hours.",
      },
      {
        label: "Urgent family matter",
        text: "An unexpected family matter requires my immediate attention. I will coordinate with the team to keep tasks on track.",
      },
      {
        label: "Family event / wedding",
        text: "I would like to take personal leave to attend a close family event.",
      },
    ],
    SICK: [
      {
        label: "Medical appointment",
        text: "I am requesting sick leave for a scheduled medical appointment and can provide a medical certificate if required.",
      },
      {
        label: "Feeling unwell",
        text: "I am currently feeling unwell and need time to rest and recover so I can return to work at full capacity.",
      },
      {
        label: "Caring for sick family member",
        text: "A family member is unwell and requires care, so I am requesting leave to support my family.",
      },
    ],
    UNPAID: [
      {
        label: "Extended planned leave",
        text: "I am requesting planned unpaid leave for personal reasons. A full handover plan has been prepared for my absence.",
      },
      {
        label: "Personal commitments",
        text: "I need to take unpaid leave to handle important personal commitments and will ensure all responsibilities are covered.",
      },
    ],
  },
};

function shiftIsoDays(baseIso: string, offsetDays: number): string {
  const d = new Date(`${baseIso}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return baseIso;
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function getNextMondayIso(baseIso: string): string {
  const d = new Date(`${baseIso}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return baseIso;
  const dow = d.getUTCDay(); // 0=Sun, 1=Mon...
  const daysUntilMon = dow === 0 ? 1 : 8 - dow;
  d.setUTCDate(d.getUTCDate() + daysUntilMon);
  return d.toISOString().slice(0, 10);
}

function addWorkingDaysToIso(
  startIso: string,
  workingDaysCount: number
): string {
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

function analyzeDateRange(
  startIso: string,
  endIso: string
): { workingDays: number; calendarDays: number; weekendDays: number } | null {
  if (!startIso || !endIso) return null;
  const start = new Date(`${startIso}T00:00:00.000Z`);
  const end = new Date(`${endIso}T00:00:00.000Z`);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return null;
  }

  let workingDays = 0;
  let calendarDays = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    calendarDays++;
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      workingDays++;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return {
    workingDays,
    calendarDays,
    weekendDays: calendarDays - workingDays,
  };
}

export function LeaveRequestForm({
  currentUser,
  workflowSteps,
  workflowVersion,
  annualQuota,
  defaultDateIso,
  initialValues,
  lang = "vi",
}: LeaveRequestFormProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [isPending, startTransition] = useTransition();

  const [leaveType, setLeaveType] = useState<LeaveType>(
    initialValues?.leaveType ?? "ANNUAL"
  );
  const [startDate, setStartDate] = useState<string>(
    initialValues?.startDate ?? defaultDateIso
  );
  const [endDate, setEndDate] = useState<string>(
    initialValues?.endDate ?? initialValues?.startDate ?? defaultDateIso
  );
  const [reason, setReason] = useState<string>(initialValues?.reason ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const rangeStats = useMemo(
    () => analyzeDateRange(startDate, endDate),
    [startDate, endDate]
  );
  const computedDays = rangeStats?.workingDays ?? null;

  const quickStartPresets = useMemo(
    () => [
      {
        key: "today",
        label: lang === "en" ? "Today" : "Hôm nay",
        iso: defaultDateIso,
      },
      {
        key: "tomorrow",
        label: lang === "en" ? "Tomorrow" : "Ngày mai",
        iso: shiftIsoDays(defaultDateIso, 1),
      },
      {
        key: "nextMon",
        label: lang === "en" ? "Next Mon" : "Thứ 2 tới",
        iso: getNextMondayIso(defaultDateIso),
      },
    ],
    [defaultDateIso, lang]
  );

  const suggestions = CONTEXTUAL_SUGGESTIONS[lang][leaveType];

  function handleStartDateChange(nextStart: string) {
    setStartDate(nextStart);
    if (endDate && nextStart > endDate) {
      setEndDate(nextStart);
    }
  }

  function handleQuickStart(nextStartIso: string) {
    const keepDays =
      computedDays !== null && computedDays > 0 ? computedDays : 1;
    setStartDate(nextStartIso);
    setEndDate(addWorkingDaysToIso(nextStartIso, keepDays));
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

  const isWeekendOnlySelection =
    rangeStats !== null && rangeStats.workingDays === 0;

  const quotaOverflow = useMemo(() => {
    if (!annualQuota || leaveType !== "ANNUAL" || !computedDays || computedDays <= 0) {
      return null;
    }
    return checkAnnualQuotaOverflow(annualQuota, computedDays);
  }, [annualQuota, leaveType, computedDays]);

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

        {/* 1. Hình thức nghỉ phép */}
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
                      ? "border-brand bg-teal-50/60 shadow-sm dark:border-teal-500 dark:bg-brand-deep/40"
                      : "border-slate-200/80 bg-white/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-surface-darkCanvas/60 dark:hover:border-slate-700 dark:hover:bg-surface-darkHover"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                      isSelected
                        ? "bg-brand text-white"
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

        {/* 2. Thời gian nghỉ + Chọn nhanh mốc bắt đầu & số ngày */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {t.newRequest.dateHeading}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {/* Chọn nhanh ngày bắt đầu */}
              <div className="inline-flex items-center gap-1 rounded-xl bg-surface-canvas p-1 dark:bg-surface-darkCanvas">
                {quickStartPresets.map((preset) => {
                  const isActive = startDate === preset.iso;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickStart(preset.iso)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
                        isActive
                          ? "bg-white text-brand shadow-sm dark:bg-surface-darkCard dark:text-teal-300"
                          : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Chọn nhanh số ngày */}
              <div className="flex items-center gap-1">
                {QUICK_DURATIONS.map((days) => {
                  const isMatched = computedDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickDuration(days)}
                      className={cn(
                        "tabular-nums rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                        isMatched
                          ? "bg-surface-ink text-white hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
                          : "bg-slate-100 text-slate-600 hover:bg-brand-tint hover:text-brand dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-brand-deep/60 dark:hover:text-white"
                      )}
                    >
                      {days} {t.requests.daysUnit}
                    </button>
                  );
                })}
              </div>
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

          {/* Cảnh báo rõ ràng khi chọn trúng T7/CN */}
          {isWeekendOnlySelection ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {lang === "en"
                  ? "The selected range falls only on Saturday/Sunday (weekend). Please select at least one weekday (Mon–Fri) to submit a leave request."
                  : "Khoảng ngày bạn chọn chỉ rơi vào Thứ 7 / Chủ nhật (ngày nghỉ cuối tuần) nên chưa tính ngày phép. Hãy chọn thêm ít nhất 1 ngày làm việc (T2–T6)."}
              </span>
            </div>
          ) : rangeStats && rangeStats.weekendDays > 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-surface-canvas px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:bg-surface-darkCanvas dark:text-slate-300">
              <CalendarClock className="h-4 w-4 shrink-0 text-brand dark:text-teal-400" />
              <span>
                {lang === "en"
                  ? `${rangeStats.calendarDays} calendar days total · Automatically excluded ${rangeStats.weekendDays} weekend day(s) (Sat/Sun).`
                  : `Tổng ${rangeStats.calendarDays} ngày lịch · Đã tự động trừ ${rangeStats.weekendDays} ngày cuối tuần (T7/CN).`}
              </span>
            </div>
          ) : null}
        </div>

        {/* 3. Lý do nghỉ + Gợi ý thông minh theo đúng loại phép */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="reason"
              className="block text-base font-bold text-slate-900 dark:text-white"
            >
              {t.newRequest.reasonHeading}
            </label>

            {reason.trim().length > 0 ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => setReason("")}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>{lang === "en" ? "Clear" : "Xóa nhanh"}</span>
              </button>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-brand dark:text-teal-400" />
              <span>
                {lang === "en"
                  ? `Quick suggestions for ${t.leaveTypes[leaveType]}:`
                  : `Gợi ý nhanh cho ${t.leaveTypes[leaveType]} (bấm để điền rồi sửa lại theo ý bạn):`}
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((item) => {
                const isSelected = reason.trim() === item.text.trim();
                return (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isPending}
                    onClick={() => setReason(item.text)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      isSelected
                        ? "border-brand bg-teal-50 text-brand dark:border-teal-500 dark:bg-brand-deep/50 dark:text-teal-300"
                        : "border-slate-200 bg-surface-canvas/80 text-slate-700 hover:border-brand hover:bg-brand-tint/60 hover:text-brand dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-300 dark:hover:border-teal-500 dark:hover:bg-brand-deep/50 dark:hover:text-white"
                    )}
                  >
                    + {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <textarea
              id="reason"
              rows={5}
              required
              maxLength={1000}
              value={reason}
              disabled={isPending}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t.newRequest.reasonPlaceholder}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500"
            />
            <div className="flex items-center justify-between px-1 text-xs text-slate-400 dark:text-slate-500">
              <span>
                {lang === "en"
                  ? "Tip: Mention handover details if you are away for multiple days."
                  : "Mẹo: Nên ghi rõ người hỗ trợ hoặc bàn giao nếu nghỉ nhiều ngày."}
              </span>
              <span className="tabular-nums font-medium">
                {reason.length}/1000
              </span>
            </div>
          </div>
        </div>

        {/* Cảnh báo mềm (không chặn cứng) khi nghỉ phép năm vượt quá quỹ */}
        {quotaOverflow?.exceeds && annualQuota ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-amber-300/90 bg-amber-50/90 px-4 py-3.5 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="font-bold">
                {lang === "en"
                  ? `Annual leave quota warning (+${quotaOverflow.overflowDays} day(s) over limit)`
                  : `Cảnh báo vượt quỹ phép năm (+${quotaOverflow.overflowDays} ngày vượt mức)`}
              </p>
              <p className="text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                {lang === "en"
                  ? `This request brings your ${annualQuota.year} annual leave total to ${quotaOverflow.projectedTotal}/${annualQuota.totalQuota} days. You can still submit this request for urgent or unforeseen circumstances so your manager can review it, or switch to Personal / Unpaid leave.`
                  : `Đơn này sẽ nâng tổng phép năm ${annualQuota.year} lên ${quotaOverflow.projectedTotal}/${annualQuota.totalQuota} ngày (đã vượt quỹ ${quotaOverflow.overflowDays} ngày). Bạn vẫn có thể nộp đơn nếu thuộc tình huống khẩn cấp để cấp trên xem xét, hoặc chuyển sang Nghỉ việc riêng / Nghỉ không lương.`}
              </p>
            </div>
          </div>
        ) : null}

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
            className="inline-flex items-center gap-2.5 rounded-xl bg-surface-ink px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-brand hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 dark:bg-brand dark:hover:bg-brand-hover"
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

      {/* Cột tóm tắt bên phải */}
      <aside className="surface-card space-y-6 p-7 sm:p-8 xl:sticky xl:top-10">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-5 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {t.newRequest.workingDaysLabel}
            </p>
            <p
              className={cn(
                "tabular-nums mt-1 text-4xl font-extrabold tracking-tight",
                isWeekendOnlySelection
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-brand dark:text-teal-400"
              )}
            >
              {computedDays !== null && computedDays > 0
                ? `${computedDays} ${t.requests.daysUnit}`
                : `0 ${t.requests.daysUnit}`}
            </p>
            {rangeStats && rangeStats.weekendDays > 0 && rangeStats.workingDays > 0 ? (
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {lang === "en"
                  ? `Excluded ${rangeStats.weekendDays} weekend day(s)`
                  : `Đã trừ ${rangeStats.weekendDays} ngày T7/CN`}
              </p>
            ) : null}
          </div>
          <span className="rounded-xl bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-700 dark:bg-brand-deep/50 dark:text-teal-300">
            {t.leaveTypes[leaveType]}
          </span>
        </div>

        {/* Khối Quỹ ngày phép năm */}
        {annualQuota ? (
          <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-surface-canvas/75 p-4 dark:border-slate-800 dark:bg-surface-darkCanvas">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {lang === "en"
                  ? `Annual Leave Quota (${annualQuota.year})`
                  : `Quỹ phép năm ${annualQuota.year}`}
              </span>
              {annualQuota.exceededDays > 0 ? (
                <span className="tabular-nums rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                  {lang === "en"
                    ? `Over by ${annualQuota.exceededDays}d`
                    : `Vượt ${annualQuota.exceededDays} ngày`}
                </span>
              ) : (
                <span className="tabular-nums text-xs font-bold text-brand dark:text-teal-300">
                  {lang === "en"
                    ? `${annualQuota.remainingDays}d left`
                    : `Còn ${annualQuota.remainingDays} ngày`}
                </span>
              )}
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  annualQuota.exceededDays > 0 || quotaOverflow?.exceeds
                    ? "bg-amber-500"
                    : "bg-brand"
                )}
                style={{
                  width: `${Math.min(
                    100,
                    annualQuota.totalQuota > 0
                      ? ((annualQuota.usedDays + annualQuota.pendingDays) /
                          annualQuota.totalQuota) *
                          100
                      : 100
                  )}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5 text-center text-[11px]">
              <div className="rounded-lg bg-white px-2 py-1.5 dark:bg-surface-darkCard">
                <p className="text-slate-500 dark:text-slate-400">
                  {lang === "en" ? "Quota" : "Được cấp"}
                </p>
                <p className="tabular-nums font-bold text-slate-900 dark:text-white">
                  {annualQuota.totalQuota}
                </p>
              </div>
              <div className="rounded-lg bg-white px-2 py-1.5 dark:bg-surface-darkCard">
                <p className="text-slate-500 dark:text-slate-400">
                  {lang === "en" ? "Used" : "Đã dùng"}
                </p>
                <p className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  {annualQuota.usedDays}
                </p>
              </div>
              <div className="rounded-lg bg-white px-2 py-1.5 dark:bg-surface-darkCard">
                <p className="text-slate-500 dark:text-slate-400">
                  {lang === "en" ? "Pending" : "Đang chờ"}
                </p>
                <p className="tabular-nums font-bold text-amber-700 dark:text-amber-400">
                  {annualQuota.pendingDays}
                </p>
              </div>
            </div>
          </div>
        ) : null}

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
                ? startDate === endDate
                  ? formatDateVi(`${startDate}T00:00:00.000Z`)
                  : `${formatDateVi(`${startDate}T00:00:00.000Z`)} → ${formatDateVi(`${endDate}T00:00:00.000Z`)}`
                : t.newRequest.notSelected}
            </dd>
          </div>
        </dl>

        {workflowSteps.length > 0 ? (
          <div className="border-t border-slate-200/70 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t.newRequest.flowLabel}
              </p>
              {workflowVersion !== undefined ? (
                <span className="tabular-nums rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 dark:bg-brand-deep/60 dark:text-teal-300">
                  v{workflowVersion}
                </span>
              ) : null}
            </div>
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
