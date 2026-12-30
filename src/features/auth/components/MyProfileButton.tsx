"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LeaveType } from "@prisma/client";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  Camera,
  CheckCircle2,
  Compass,
  Home,
  Info,
  KeyRound,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateRangeVi, formatDateVi } from "@/lib/format";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import { BOD_ROLE_CODES, ROLE_CODES } from "@/features/organization/types";
import type { AnnualLeaveQuotaSummary } from "@/features/leave-requests/quota";
import { VietnameseDatePicker } from "@/components/ui/VietnameseDatePicker";
import {
  changePasswordAction,
  submitMyProfileUpdateAction,
} from "../actions";

export interface MyProfileUserData {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  dateOfBirth: Date | string | null;
  placeOfBirth: string | null;
  hometown: string | null;
  residenceAddress: string | null;
  avatarUrl: string | null;
  department: { code: string; name: string };
  role: { code: string; name: string; level: number };
}

export interface ApprovedLeaveRecord {
  id: string;
  leaveType: LeaveType;
  startDate: Date | string;
  endDate: Date | string;
  totalDays: number;
}

interface MyProfileButtonProps {
  user: MyProfileUserData;
  approvedLeaves?: ApprovedLeaveRecord[];
  annualQuota?: AnnualLeaveQuotaSummary;
  lang: Locale;
}

function toIsoDateInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/**
 * Cắt vuông chính giữa và nén ảnh đại diện về 320x320 (JPEG) để lưu gọn, sắc nét.
 */
async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read_failed"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode_failed"));
    image.src = dataUrl;
  });

  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_failed");

  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = (img.height - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

  return canvas.toDataURL("image/jpeg", 0.85);
}

export function MyProfileButton({
  user,
  approvedLeaves = [],
  annualQuota,
  lang,
}: MyProfileButtonProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = user.role.code === ROLE_CODES.ADMIN;
  const isBod = BOD_ROLE_CODES.has(user.role.code);
  const canEditPersonalInfo = !isBod;

  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [modalTab, setModalTab] = useState<"PROFILE" | "LEAVES" | "PASSWORD">(
    "PROFILE"
  );

  const currentYear = new Date().getFullYear();
  const approvedDaysThisYear = approvedLeaves.reduce((sum, item) => {
    const startYear = new Date(item.startDate).getUTCFullYear();
    return startYear === currentYear ? sum + item.totalDays : sum;
  }, 0);
  const [isEditing, setIsEditing] = useState(false);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [gender, setGender] = useState(user.gender ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(
    toIsoDateInput(user.dateOfBirth)
  );
  const [placeOfBirth, setPlaceOfBirth] = useState(user.placeOfBirth ?? "");
  const [hometown, setHometown] = useState(user.hometown ?? "");
  const [residenceAddress, setResidenceAddress] = useState(
    user.residenceAddress ?? ""
  );
  const [pendingAvatar, setPendingAvatar] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function closeModal() {
    if (isPending || isClosing) return;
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
      if (e.key === "Escape" && !isPending) closeModal();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isPending, isClosing]);

  function openModal() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setModalTab("PROFILE");
    setPhone(user.phone ?? "");
    setGender(user.gender ?? "");
    setDateOfBirth(toIsoDateInput(user.dateOfBirth));
    setPlaceOfBirth(user.placeOfBirth ?? "");
    setHometown(user.hometown ?? "");
    setResidenceAddress(user.residenceAddress ?? "");
    setPendingAvatar(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setIsEditing(false);
    setFeedback(null);
    setIsOpen(true);
  }

  function handleChangePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    if (newPassword !== confirmPassword) {
      setFeedback({ type: "error", text: t.password.mismatchError });
      return;
    }

    startTransition(async () => {
      const res = await changePasswordAction({
        currentPassword,
        newPassword,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({ type: "success", text: res.message });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    });
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFeedback(null);

    try {
      const compressed = await compressAvatarFile(file);
      setPendingAvatar(compressed);
    } catch {
      setFeedback({ type: "error", text: t.myProfile.avatarError });
    }
  }

  const initialDob = toIsoDateInput(user.dateOfBirth);
  const hasTextChanges =
    canEditPersonalInfo &&
    (phone.trim() !== (user.phone ?? "") ||
      gender !== (user.gender ?? "") ||
      dateOfBirth !== initialDob ||
      placeOfBirth.trim() !== (user.placeOfBirth ?? "") ||
      hometown.trim() !== (user.hometown ?? "") ||
      residenceAddress.trim() !== (user.residenceAddress ?? ""));
  const hasAnyChange = hasTextChanges || pendingAvatar !== null;

  function handleSubmitChanges(e?: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    if (!hasAnyChange) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await submitMyProfileUpdateAction({
        ...(canEditPersonalInfo && phone.trim() !== (user.phone ?? "")
          ? { phone: phone.trim() || null }
          : {}),
        ...(canEditPersonalInfo && gender !== (user.gender ?? "")
          ? { gender: gender || null }
          : {}),
        ...(canEditPersonalInfo && dateOfBirth !== initialDob
          ? { dateOfBirth: dateOfBirth || null }
          : {}),
        ...(canEditPersonalInfo &&
        placeOfBirth.trim() !== (user.placeOfBirth ?? "")
          ? { placeOfBirth: placeOfBirth.trim() || null }
          : {}),
        ...(canEditPersonalInfo && hometown.trim() !== (user.hometown ?? "")
          ? { hometown: hometown.trim() || null }
          : {}),
        ...(canEditPersonalInfo &&
        residenceAddress.trim() !== (user.residenceAddress ?? "")
          ? { residenceAddress: residenceAddress.trim() || null }
          : {}),
        ...(pendingAvatar !== null ? { avatarUrl: pendingAvatar } : {}),
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({ type: "success", text: res.message });
      setPendingAvatar(null);
      setIsEditing(false);
      router.refresh();
    });
  }

  const displayedAvatar = pendingAvatar ?? user.avatarUrl;
  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500";

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-surface-ink px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand hover:shadow-md active:scale-[0.97] dark:bg-brand dark:hover:bg-brand-hover"
      >
        <UserRound className="h-3.5 w-3.5 transition-transform duration-150 group-hover:scale-110" />
        <span>{t.myProfile.openButton}</span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="my-profile-modal-title"
              className={cn(
                "fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm",
                isClosing
                  ? "animate-modal-backdrop-out"
                  : "animate-modal-backdrop-in"
              )}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && !isPending) {
                  closeModal();
                }
              }}
            >
              <div
                className={cn(
                  "surface-card max-h-[92vh] w-full max-w-4xl overflow-y-auto p-7 sm:p-9",
                  isClosing
                    ? "animate-modal-card-out"
                    : "animate-modal-card-in"
                )}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                      <UserRound className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="my-profile-modal-title"
                        className="text-xl font-bold tracking-tight text-slate-950 dark:text-white"
                      >
                        {t.myProfile.modalTitle}
                      </h2>
                      <p className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                        {user.employeeCode} · {user.email}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={closeModal}
                    aria-label="Close"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Thông báo kết quả */}
                {feedback ? (
                  <div
                    role={feedback.type === "error" ? "alert" : "status"}
                    className={cn(
                      "mt-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium",
                      feedback.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200"
                        : "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
                    )}
                  >
                    {feedback.type === "success" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                ) : null}

                {/* Bố cục ngang 2 cột chuyên nghiệp */}
                <div className="mt-6 grid gap-8 md:grid-cols-[260px_1fr]">
                  {/* CỘT TRÁI: KHUNG AVATAR + ĐỊNH DANH */}
                  <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-surface-canvas/70 p-6 text-center dark:border-slate-800 dark:bg-surface-darkCanvas">
                    <div className="relative">
                      <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-slate-200 shadow-md transition-transform duration-200 hover:scale-[1.03] dark:border-slate-800 dark:bg-slate-800">
                        {displayedAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={displayedAvatar}
                            alt={user.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserRound className="h-14 w-14 text-slate-400 dark:text-slate-500" />
                        )}
                      </div>

                      {pendingAvatar ? (
                        <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                          {t.myProfile.avatarPendingTag}
                        </span>
                      ) : null}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    <div className="mt-5 flex w-full flex-col gap-2">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-brand hover:text-brand disabled:opacity-50 dark:border-slate-700 dark:bg-surface-darkCard dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <span>
                          {displayedAvatar
                            ? t.myProfile.changeAvatar
                            : t.myProfile.addAvatar}
                        </span>
                      </button>

                      {pendingAvatar ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setPendingAvatar(null)}
                          className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400"
                        >
                          {t.myProfile.cancelAvatar}
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-5 w-full space-y-2 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                      <p className="text-base font-bold text-slate-950 dark:text-white">
                        {user.name}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <span className="rounded-lg bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-surface-darkCard dark:text-slate-300">
                          {translateDepartmentName(
                            user.department.code,
                            user.department.name,
                            lang
                          )}
                        </span>
                        <span className="rounded-lg bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                          {translateRoleName(
                            user.role.code,
                            user.role.name,
                            lang
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* CỘT PHẢI: TAB THÔNG TIN CÁ NHÂN & ĐỔI MẬT KHẨU */}
                  <div className="flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      {/* Thanh chuyển 2 tab trong popup */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-slate-800">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setModalTab("PROFILE");
                              setFeedback(null);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors",
                              modalTab === "PROFILE"
                                ? "bg-surface-ink text-white dark:bg-brand"
                                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                            )}
                          >
                            <UserRound className="h-3.5 w-3.5" />
                            <span>{t.organization.users.personalSection}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalTab("LEAVES");
                              setFeedback(null);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors",
                              modalTab === "LEAVES"
                                ? "bg-surface-ink text-white dark:bg-brand"
                                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                            )}
                          >
                            <CalendarDays className="h-3.5 w-3.5" />
                            <span>{t.monitor.leaveHistoryTab}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalTab("PASSWORD");
                              setFeedback(null);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors",
                              modalTab === "PASSWORD"
                                ? "bg-surface-ink text-white dark:bg-brand"
                                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                            )}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>{t.password.openButton}</span>
                          </button>
                        </div>

                        {modalTab === "PROFILE" && canEditPersonalInfo ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setFeedback(null);
                              if (isEditing) {
                                setPhone(user.phone ?? "");
                                setGender(user.gender ?? "");
                                setDateOfBirth(initialDob);
                                setPlaceOfBirth(user.placeOfBirth ?? "");
                                setHometown(user.hometown ?? "");
                                setResidenceAddress(user.residenceAddress ?? "");
                              }
                              setIsEditing((prev) => !prev);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors",
                              isEditing
                                ? "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                                : "bg-brand-soft text-brand hover:bg-brand-tint dark:bg-brand-deep/50 dark:text-teal-300"
                            )}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>
                              {isEditing
                                ? t.myProfile.cancelEdit
                                : t.myProfile.editToggle}
                            </span>
                          </button>
                        ) : null}
                      </div>

                      <div key={modalTab} className="animate-tab-panel-in">
                      {modalTab === "LEAVES" ? (
                        <div className="space-y-4">
                          {annualQuota ? (
                            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-surface-canvas/75 p-4 dark:border-slate-800 dark:bg-surface-darkCanvas">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                  {lang === "en"
                                    ? `Annual Leave Quota (${annualQuota.year})`
                                    : `Quỹ ngày phép năm ${annualQuota.year}`}
                                </span>
                                {annualQuota.exceededDays > 0 ? (
                                  <span className="tabular-nums rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                                    {lang === "en"
                                      ? `Exceeded by ${annualQuota.exceededDays}d`
                                      : `Vượt quỹ ${annualQuota.exceededDays} ngày`}
                                  </span>
                                ) : (
                                  <span className="tabular-nums rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                                    {lang === "en"
                                      ? `${annualQuota.remainingDays} ${t.requests.daysUnit} remaining`
                                      : `Còn lại ${annualQuota.remainingDays} ${t.requests.daysUnit}`}
                                  </span>
                                )}
                              </div>

                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all duration-300",
                                    annualQuota.exceededDays > 0
                                      ? "bg-amber-500"
                                      : "bg-brand"
                                  )}
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      annualQuota.totalQuota > 0
                                        ? ((annualQuota.usedDays +
                                            annualQuota.pendingDays) /
                                            annualQuota.totalQuota) *
                                            100
                                        : 100
                                    )}%`,
                                  }}
                                />
                              </div>

                              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                                <div className="rounded-xl bg-white p-2 dark:bg-surface-darkCard">
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {lang === "en" ? "Quota" : "Quỹ năm"}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-sm font-extrabold text-slate-950 dark:text-white">
                                    {annualQuota.totalQuota}
                                  </p>
                                </div>
                                <div className="rounded-xl bg-white p-2 dark:bg-surface-darkCard">
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {lang === "en" ? "Used" : "Đã dùng"}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                                    {annualQuota.usedDays}
                                  </p>
                                </div>
                                <div className="rounded-xl bg-white p-2 dark:bg-surface-darkCard">
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {lang === "en" ? "Pending" : "Đang chờ"}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-sm font-extrabold text-amber-700 dark:text-amber-400">
                                    {annualQuota.pendingDays}
                                  </p>
                                </div>
                                <div className="rounded-xl bg-white p-2 dark:bg-surface-darkCard">
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {lang === "en" ? "Left" : "Còn lại"}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-sm font-extrabold text-brand dark:text-teal-300">
                                    {annualQuota.remainingDays}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between rounded-xl border border-teal-200/80 bg-brand-soft px-4 py-3 dark:border-brand-deep dark:bg-brand-deep/35">
                              <span className="text-xs font-semibold text-brand dark:text-teal-300">
                                {t.monitor.approvedDaysThisYear} ({currentYear})
                              </span>
                              <span className="tabular-nums text-lg font-extrabold text-brand dark:text-teal-300">
                                {approvedDaysThisYear} {t.requests.daysUnit}
                              </span>
                            </div>
                          )}

                          {approvedLeaves.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
                              {t.monitor.noApprovedLeaves}
                            </p>
                          ) : (
                            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                              {approvedLeaves.map((lv) => (
                                <Link
                                  key={lv.id}
                                  href={`/requests/${lv.id}`}
                                  onClick={() => setIsOpen(false)}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface-canvas/70 px-3.5 py-2.5 text-xs transition-colors hover:border-brand dark:border-slate-800 dark:bg-surface-darkCanvas"
                                >
                                  <div>
                                    <p className="tabular-nums font-bold text-slate-900 dark:text-white">
                                      {formatDateRangeVi(
                                        lv.startDate,
                                        lv.endDate
                                      )}
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {t.leaveTypes[lv.leaveType]}
                                    </p>
                                  </div>
                                  <span className="tabular-nums rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    {lv.totalDays} {t.requests.daysUnit}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : modalTab === "PASSWORD" ? (
                        <form
                          id="my-profile-password-form"
                          onSubmit={handleChangePasswordSubmit}
                          className="space-y-4"
                        >
                          {!isAdmin ? (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-xs font-medium text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                              <span>
                                {lang === "en"
                                  ? "Your password change request will be reviewed and approved by System Admin (ADMIN) before taking effect."
                                  : "Yêu cầu đổi mật khẩu sẽ được gửi tới Quản trị hệ thống (ADMIN) xét duyệt trước khi mật khẩu mới có hiệu lực."}
                              </span>
                            </div>
                          ) : null}

                          <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                              {t.password.currentLabel}
                            </label>
                            <input
                              type="password"
                              required
                              autoComplete="current-password"
                              value={currentPassword}
                              disabled={isPending}
                              onChange={(e) =>
                                setCurrentPassword(e.target.value)
                              }
                              className={inputClass}
                            />
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                {t.password.newLabel}
                              </label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                maxLength={100}
                                autoComplete="new-password"
                                value={newPassword}
                                disabled={isPending}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className={inputClass}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                {t.password.confirmLabel}
                              </label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                maxLength={100}
                                autoComplete="new-password"
                                value={confirmPassword}
                                disabled={isPending}
                                onChange={(e) =>
                                  setConfirmPassword(e.target.value)
                                }
                                className={inputClass}
                              />
                            </div>
                          </div>
                        </form>
                      ) : (
                        <div className="space-y-4">
                          {/* Ghi chú quy tắc duyệt */}
                          {!isAdmin ? (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-xs font-medium text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                              <span>
                                {isBod
                                  ? t.myProfile.bodReadOnlyNotice
                                  : t.myProfile.approvalNotice}
                              </span>
                            </div>
                          ) : null}

                          {isEditing && canEditPersonalInfo ? (
                            <form
                              id="my-profile-edit-form"
                              onSubmit={handleSubmitChanges}
                              className="grid gap-4 sm:grid-cols-2"
                            >
                              <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {t.organization.users.phone}
                                </label>
                                <input
                                  type="tel"
                                  maxLength={20}
                                  value={phone}
                                  disabled={isPending}
                                  onChange={(e) => setPhone(e.target.value)}
                                  placeholder="0901 234 567"
                                  className={inputClass}
                                />
                              </div>

                              <div className="space-y-1.5">
                                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {t.organization.users.gender}
                                </span>
                                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-300 bg-surface-canvas/60 p-1 dark:border-slate-700 dark:bg-surface-darkCanvas">
                                  {(["MALE", "FEMALE"] as const).map(
                                    (code) => {
                                      const active = gender === code;
                                      return (
                                        <button
                                          key={code}
                                          type="button"
                                          disabled={isPending}
                                          onClick={() =>
                                            setGender(active ? "" : code)
                                          }
                                          className={cn(
                                            "rounded-lg py-1.5 text-xs font-semibold transition-colors",
                                            active
                                              ? "bg-brand text-white shadow-sm"
                                              : "text-slate-600 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:bg-surface-darkCard dark:hover:text-white"
                                          )}
                                        >
                                          {t.organization.users.genderOptions[code]}
                                        </button>
                                      );
                                    }
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <label
                                  htmlFor="my-profile-dob"
                                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                                >
                                  {t.organization.users.dateOfBirth}
                                </label>
                                <VietnameseDatePicker
                                  id="my-profile-dob"
                                  value={dateOfBirth}
                                  disabled={isPending}
                                  compact
                                  allowClear
                                  showYearMonthPicker
                                  lang={lang}
                                  onChange={setDateOfBirth}
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {t.organization.users.placeOfBirth}
                                </label>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={placeOfBirth}
                                  disabled={isPending}
                                  onChange={(e) =>
                                    setPlaceOfBirth(e.target.value)
                                  }
                                  placeholder="TP. Hồ Chí Minh"
                                  className={inputClass}
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {t.organization.users.hometown}
                                </label>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={hometown}
                                  disabled={isPending}
                                  onChange={(e) => setHometown(e.target.value)}
                                  placeholder="Bến Tre"
                                  className={inputClass}
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {t.organization.users.residenceAddress}
                                </label>
                                <input
                                  type="text"
                                  maxLength={250}
                                  value={residenceAddress}
                                  disabled={isPending}
                                  onChange={(e) =>
                                    setResidenceAddress(e.target.value)
                                  }
                                  placeholder="Quận 7, TP. Hồ Chí Minh"
                                  className={inputClass}
                                />
                              </div>
                            </form>
                          ) : (
                            <div className="grid gap-3.5 sm:grid-cols-2">
                              <InfoCard
                                icon={Phone}
                                label={t.organization.users.phone}
                                value={
                                  user.phone || t.organization.users.notProvided
                                }
                                isEmpty={!user.phone}
                              />
                              <InfoCard
                                icon={UserRound}
                                label={t.organization.users.gender}
                                value={
                                  user.gender &&
                                  user.gender in t.organization.users.genderOptions
                                    ? t.organization.users.genderOptions[
                                        user.gender as "MALE" | "FEMALE"
                                      ]
                                    : t.organization.users.notProvided
                                }
                                isEmpty={!user.gender}
                              />
                              <InfoCard
                                icon={Calendar}
                                label={t.organization.users.dateOfBirth}
                                value={
                                  user.dateOfBirth
                                    ? formatDateVi(user.dateOfBirth)
                                    : t.organization.users.notProvided
                                }
                                isEmpty={!user.dateOfBirth}
                              />
                              <InfoCard
                                icon={MapPin}
                                label={t.organization.users.placeOfBirth}
                                value={
                                  user.placeOfBirth ||
                                  t.organization.users.notProvided
                                }
                                isEmpty={!user.placeOfBirth}
                              />
                              <InfoCard
                                icon={Compass}
                                label={t.organization.users.hometown}
                                value={
                                  user.hometown ||
                                  t.organization.users.notProvided
                                }
                                isEmpty={!user.hometown}
                              />
                              <InfoCard
                                icon={Home}
                                label={t.organization.users.residenceAddress}
                                value={
                                  user.residenceAddress ||
                                  t.organization.users.notProvided
                                }
                                isEmpty={!user.residenceAddress}
                              />
                            </div>
                          )}
                        </div>
                      )}
                      </div>
                    </div>

                    {/* Footer hành động */}
                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={closeModal}
                        className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        {t.password.closeButton}
                      </button>

                      {modalTab === "PASSWORD" ? (
                        <button
                          type="submit"
                          form="my-profile-password-form"
                          disabled={isPending}
                          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-50"
                        >
                          {isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <KeyRound className="h-4 w-4" />
                          )}
                          <span>
                            {isAdmin
                              ? t.password.submitButton
                              : t.myProfile.submitProposal}
                          </span>
                        </button>
                      ) : modalTab === "PROFILE" && hasAnyChange ? (
                        <button
                          type={isEditing ? "submit" : "button"}
                          form={isEditing ? "my-profile-edit-form" : undefined}
                          disabled={isPending}
                          onClick={
                            isEditing ? undefined : () => handleSubmitChanges()
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-50"
                        >
                          {isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                          <span>
                            {isAdmin
                              ? t.myProfile.saveDirect
                              : !isEditing && pendingAvatar
                                ? t.myProfile.submitAvatarOnly
                                : t.myProfile.submitProposal}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
  isEmpty,
  className,
}: {
  icon: typeof Calendar;
  label: string;
  value: string;
  isEmpty: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-1.5 rounded-xl border border-slate-200/80 bg-surface-canvas/65 px-4 py-3.5 dark:border-slate-800 dark:bg-surface-darkCanvas",
        className
      )}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <Icon className="h-3.5 w-3.5 text-brand dark:text-teal-400" />
        <span>{label}</span>
      </div>
      <p
        className={cn(
          "text-sm font-semibold",
          isEmpty
            ? "font-normal italic text-slate-400 dark:text-slate-500"
            : "text-slate-900 dark:text-white"
        )}
      >
        {value}
      </p>
    </div>
  );
}
