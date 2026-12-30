"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import {
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Save,
  Unlock,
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
import { CustomSelect } from "@/components/ui/CustomSelect";
import { VietnameseDatePicker } from "@/components/ui/VietnameseDatePicker";
import {
  createUserAction,
  resetUserPasswordAction,
  toggleUserActiveAction,
  updateUserAssignmentAction,
} from "../actions";
import { LOCKED_ROLE_CODES, ROLE_CODES } from "../types";
import type { OrganizationAdminData } from "../server/queries";

function toIsoDateInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSystemAdminActor: boolean;
  departments: OrganizationAdminData["departments"];
  roles: OrganizationAdminData["roles"];
  defaultDeptId: string;
  defaultRoleId: string;
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}

export function CreateUserModal({
  isOpen,
  onClose,
  isSystemAdminActor,
  departments,
  roles,
  defaultDeptId,
  defaultRoleId,
  lang,
  inputClass,
  onResult,
}: CreateUserModalProps) {
  const t = getMessages(lang);
  const [employeeCode, setEmployeeCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("123456");
  const [departmentId, setDepartmentId] = useState(defaultDeptId);
  const [roleId, setRoleId] = useState(defaultRoleId);
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [placeOfBirth, setPlaceOfBirth] = useState("");
  const [hometown, setHometown] = useState("");
  const [residenceAddress, setResidenceAddress] = useState("");
  const [annualLeaveQuota, setAnnualLeaveQuota] = useState("12");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createUserAction({
        employeeCode,
        name,
        email,
        password,
        departmentId,
        roleId,
        phone: phone || null,
        gender: gender || null,
        dateOfBirth: dateOfBirth || null,
        placeOfBirth: placeOfBirth || null,
        hometown: hometown || null,
        residenceAddress: residenceAddress || null,
        annualLeaveQuota: Number(annualLeaveQuota) || 12,
      });
      onResult(res);
      if (res.success) {
        setEmployeeCode("");
        setName("");
        setEmail("");
        setPassword("123456");
        setPhone("");
        setGender("");
        setDateOfBirth("");
        setPlaceOfBirth("");
        setHometown("");
        setResidenceAddress("");
        setAnnualLeaveQuota("12");
        onClose();
      }
    });
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <div className="surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300">
              <Plus className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {t.organization.users.addHeading}
            </h2>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {/* Thông tin cá nhân */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.organization.users.personalSection}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  disabled={isPending}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Minh Khôi"
                  className={inputClass}
                />
              </div>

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
                  {(["MALE", "FEMALE"] as const).map((code) => {
                    const active = gender === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={isPending}
                        onClick={() => setGender(active ? "" : code)}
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
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-user-dob"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  {t.organization.users.dateOfBirth}
                </label>
                <VietnameseDatePicker
                  id="create-user-dob"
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
                  onChange={(e) => setPlaceOfBirth(e.target.value)}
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

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.residenceAddress}
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={residenceAddress}
                  disabled={isPending}
                  onChange={(e) => setResidenceAddress(e.target.value)}
                  placeholder="Quận 7, TP. Hồ Chí Minh"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Cơ cấu & Tài khoản */}
          <div className="space-y-3.5 border-t border-slate-200/70 pt-5 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.organization.users.orgSection}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.employeeCode} *
                </label>
                <input
                  type="text"
                  required
                  value={employeeCode}
                  disabled={isPending}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="NV003"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.email} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  disabled={isPending}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="khoi.nm@congty.local"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.department} *
                </label>
                <CustomSelect
                  value={departmentId}
                  disabled={isPending}
                  ariaLabel={t.organization.users.department}
                  onChange={setDepartmentId}
                  options={departments.map((d) => ({
                    value: d.id,
                    label: translateDepartmentName(d.code, d.name, lang),
                    badge: d.code,
                  }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.role} *
                </label>
                <CustomSelect
                  value={roleId}
                  disabled={isPending}
                  ariaLabel={t.organization.users.role}
                  onChange={setRoleId}
                  options={roles.map((r) => ({
                    value: r.id,
                    label: translateRoleName(r.code, r.name, lang),
                    badge: `${r.code} · L${r.level}`,
                  }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.password} *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  disabled={isPending}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {lang === "en"
                    ? "Annual leave quota (days/year)"
                    : "Quỹ phép năm (ngày/năm)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={annualLeaveQuota}
                  disabled={isPending}
                  onChange={(e) => setAnnualLeaveQuota(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.organization.users.cancelReset}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand disabled:opacity-60 dark:bg-brand dark:hover:bg-brand-hover"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>
                {isSystemAdminActor
                  ? t.organization.users.createButton
                  : t.organization.users.proposeCreate}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

interface UserProfileModalProps {
  user: OrganizationAdminData["users"][number] | null;
  onClose: () => void;
  isSelf: boolean;
  isSystemAdminActor: boolean;
  departments: OrganizationAdminData["departments"];
  roles: OrganizationAdminData["roles"];
  assignableRoles: OrganizationAdminData["roles"];
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}

export function UserProfileModal({
  user,
  onClose,
  isSelf,
  isSystemAdminActor,
  departments,
  roles,
  assignableRoles,
  lang,
  inputClass,
  onResult,
}: UserProfileModalProps) {
  const t = getMessages(lang);
  const [name, setName] = useState(user?.name ?? "");
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? "");
  const [roleId, setRoleId] = useState(user?.roleId ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [gender, setGender] = useState(user?.gender ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(
    toIsoDateInput(user?.dateOfBirth)
  );
  const [placeOfBirth, setPlaceOfBirth] = useState(user?.placeOfBirth ?? "");
  const [hometown, setHometown] = useState(user?.hometown ?? "");
  const [residenceAddress, setResidenceAddress] = useState(
    user?.residenceAddress ?? ""
  );
  const [annualLeaveQuota, setAnnualLeaveQuota] = useState(
    String(user?.annualLeaveQuota ?? 12)
  );
  const [showResetPw, setShowResetPw] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!user) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [user, isPending, onClose]);

  if (!user || typeof document === "undefined") return null;

  const isCoreAccount = LOCKED_ROLE_CODES.has(user.role.code);
  const isAdminAccount = user.role.code === ROLE_CODES.ADMIN;
  const isReadOnly = !isSystemAdminActor && isCoreAccount;
  const isRolePickerLocked = isAdminAccount || isReadOnly;
  const visibleRoleOptions =
    isReadOnly || isAdminAccount ? roles : assignableRoles;

  const initialDob = toIsoDateInput(user.dateOfBirth);
  const isDirty =
    !isReadOnly &&
    (name.trim() !== user.name ||
      departmentId !== user.departmentId ||
      (!isRolePickerLocked && roleId !== user.roleId) ||
      phone.trim() !== (user.phone ?? "") ||
      gender !== (user.gender ?? "") ||
      dateOfBirth !== initialDob ||
      placeOfBirth.trim() !== (user.placeOfBirth ?? "") ||
      hometown.trim() !== (user.hometown ?? "") ||
      residenceAddress.trim() !== (user.residenceAddress ?? "") ||
      Number(annualLeaveQuota) !== (user.annualLeaveQuota ?? 12));

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || isReadOnly) return;
    startTransition(async () => {
      const res = await updateUserAssignmentAction({
        userId: user.id,
        name,
        departmentId,
        roleId: isRolePickerLocked ? user.roleId : roleId,
        phone: phone || null,
        gender: gender || null,
        dateOfBirth: dateOfBirth || null,
        placeOfBirth: placeOfBirth || null,
        hometown: hometown || null,
        residenceAddress: residenceAddress || null,
        annualLeaveQuota: Number(annualLeaveQuota),
      });
      onResult(res);
      if (res.success) {
        onClose();
      }
    });
  }

  function handleResetPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || isReadOnly) return;
    startTransition(async () => {
      const res = await resetUserPasswordAction({
        userId: user.id,
        newPassword,
      });
      onResult(res);
      if (res.success) {
        setNewPassword("");
        setShowResetPw(false);
        onClose();
      }
    });
  }

  function handleToggleActive() {
    if (!user || isReadOnly) return;
    startTransition(async () => {
      const res = await toggleUserActiveAction({
        userId: user.id,
        isActive: !user.isActive,
      });
      onResult(res);
      if (res.success) {
        onClose();
      }
    });
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <div className="surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-white",
                !user.isActive
                  ? "bg-slate-400 dark:bg-slate-700"
                  : isCoreAccount
                    ? "bg-warning-hover dark:bg-warning"
                    : "bg-brand"
              )}
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  {user.name}
                </h2>
                <span className="tabular-nums rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {user.employeeCode}
                </span>
                {isCoreAccount ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                    <Lock className="h-3 w-3" />
                    {isAdminAccount
                      ? t.organization.roles.lockedTag
                      : t.organization.roles.adminOnlyTag}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Chế độ chỉ đọc cho GĐ/PGĐ khi xem hồ sơ Ban Giám đốc / Admin */}
        {isReadOnly ? (
          <div className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadOnlyField
                label={t.organization.users.fullName}
                value={user.name}
              />
              <ReadOnlyField
                label={t.organization.users.phone}
                value={user.phone || t.organization.users.notProvided}
              />
              <ReadOnlyField
                label={t.organization.users.gender}
                value={
                  user.gender &&
                  user.gender in t.organization.users.genderOptions
                    ? t.organization.users.genderOptions[
                        user.gender as "MALE" | "FEMALE"
                      ]
                    : t.organization.users.notProvided
                }
              />
              <ReadOnlyField
                label={t.organization.users.dateOfBirth}
                value={
                  user.dateOfBirth
                    ? formatDateVi(user.dateOfBirth)
                    : t.organization.users.notProvided
                }
              />
              <ReadOnlyField
                label={t.organization.users.placeOfBirth}
                value={user.placeOfBirth || t.organization.users.notProvided}
              />
              <ReadOnlyField
                label={t.organization.users.hometown}
                value={user.hometown || t.organization.users.notProvided}
              />
              <ReadOnlyField
                label={t.organization.users.residenceAddress}
                value={
                  user.residenceAddress || t.organization.users.notProvided
                }
              />
              <ReadOnlyField
                label={t.organization.users.department}
                value={`${translateDepartmentName(user.department.code, user.department.name, lang)} (${user.department.code})`}
              />
              <ReadOnlyField
                label={t.organization.users.role}
                value={`${translateRoleName(user.role.code, user.role.name, lang)} (${user.role.code} · L${user.role.level})`}
              />
              <ReadOnlyField
                label={
                  lang === "en"
                    ? "Annual leave quota"
                    : "Quỹ phép năm"
                }
                value={`${user.annualLeaveQuota ?? 12} ${t.requests.daysUnit}`}
              />
            </div>

            <div className="flex justify-end border-t border-slate-200/70 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand dark:bg-brand"
              >
                {t.password.closeButton}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            <form onSubmit={handleSave} className="space-y-6">
              {/* Khối 1: Thông tin cá nhân */}
              <div className="space-y-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.organization.users.personalSection}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.organization.users.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      disabled={isPending}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass}
                    />
                  </div>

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
                      {(["MALE", "FEMALE"] as const).map((code) => {
                        const active = gender === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            disabled={isPending}
                            onClick={() => setGender(active ? "" : code)}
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
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`edit-user-dob-${user.id}`}
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                    >
                      {t.organization.users.dateOfBirth}
                    </label>
                    <VietnameseDatePicker
                      id={`edit-user-dob-${user.id}`}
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
                      onChange={(e) => setPlaceOfBirth(e.target.value)}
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

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.organization.users.residenceAddress}
                    </label>
                    <input
                      type="text"
                      maxLength={250}
                      value={residenceAddress}
                      disabled={isPending}
                      onChange={(e) => setResidenceAddress(e.target.value)}
                      placeholder="Quận 7, TP. Hồ Chí Minh"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Khối 2: Cơ cấu & Tài khoản */}
              <div className="space-y-3.5 border-t border-slate-200/70 pt-5 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.organization.users.orgSection}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.organization.users.department}
                    </label>
                    <CustomSelect
                      value={departmentId}
                      disabled={isPending}
                      ariaLabel={t.organization.users.department}
                      onChange={setDepartmentId}
                      options={departments.map((d) => ({
                        value: d.id,
                        label: translateDepartmentName(d.code, d.name, lang),
                        badge: d.code,
                      }))}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.organization.users.role}
                    </label>
                    {isRolePickerLocked ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/90 bg-amber-50/75 px-3.5 py-2.5 text-sm font-semibold text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                        <span className="truncate">
                          {translateRoleName(
                            user.role.code,
                            user.role.name,
                            lang
                          )}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-surface-darkCard dark:text-amber-300">
                          <Lock className="h-3 w-3" />
                          {user.role.code} · L{user.role.level}
                        </span>
                      </div>
                    ) : (
                      <CustomSelect
                        value={roleId}
                        disabled={isPending}
                        ariaLabel={t.organization.users.role}
                        onChange={setRoleId}
                        options={visibleRoleOptions.map((r) => ({
                          value: r.id,
                          label: translateRoleName(r.code, r.name, lang),
                          badge: `${r.code} · L${r.level}`,
                        }))}
                      />
                    )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {lang === "en"
                        ? "Annual leave quota (days/year)"
                        : "Quỹ phép năm (ngày/năm)"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      step={0.5}
                      value={annualLeaveQuota}
                      disabled={isPending}
                      onChange={(e) => setAnnualLeaveQuota(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Thanh nút lưu & thao tác tài khoản */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setShowResetPw((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-surface-canvas px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-300"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>{t.organization.users.resetPassword}</span>
                  </button>

                  {!isAdminAccount && !isSelf ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={handleToggleActive}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-40",
                        user.isActive
                          ? "bg-danger-soft text-danger-hover hover:bg-danger hover:text-white dark:bg-rose-950/60 dark:text-rose-300"
                          : "bg-emerald-500/15 text-emerald-800 hover:bg-emerald-600 hover:text-white dark:bg-emerald-950/60 dark:text-emerald-300"
                      )}
                    >
                      {user.isActive ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>{t.organization.users.lock}</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          <span>{t.organization.users.unlock}</span>
                        </>
                      )}
                    </button>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={onClose}
                    className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {t.organization.users.cancelReset}
                  </button>
                  <button
                    type="submit"
                    disabled={!isDirty || isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>
                      {isSystemAdminActor
                        ? t.organization.users.saveChanges
                        : t.organization.users.proposeChanges}
                    </span>
                  </button>
                </div>
              </div>
            </form>

            {showResetPw ? (
              <form
                onSubmit={handleResetPassword}
                className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-surface-canvas p-4 dark:border-slate-700 dark:bg-surface-darkCanvas"
              >
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={100}
                  value={newPassword}
                  disabled={isPending}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t.organization.users.newPasswordPlaceholder}
                  className={cn(inputClass, "flex-1")}
                />
                <button
                  type="submit"
                  disabled={isPending || newPassword.length < 6}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-surface-ink px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand disabled:opacity-45 dark:bg-brand"
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <KeyRound className="h-3.5 w-3.5" />
                  )}
                  <span>{t.organization.users.confirmReset}</span>
                </button>
              </form>
            ) : null}

            {/* Lịch sử nghỉ phép đã duyệt của nhân sự này */}
            <div className="space-y-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.monitor.leaveHistoryTab}
                </h3>
                <span className="tabular-nums rounded-lg bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand-deep/50 dark:text-teal-300">
                  {t.monitor.approvedDaysThisYear}:{" "}
                  {user.leaveRequests.reduce((sum, lv) => {
                    const yr = new Date(lv.startDate).getUTCFullYear();
                    return yr === new Date().getFullYear()
                      ? sum + lv.totalDays
                      : sum;
                  }, 0)}{" "}
                  {t.requests.daysUnit}
                </span>
              </div>

              {user.leaveRequests.length === 0 ? (
                <p className="text-xs italic text-slate-400 dark:text-slate-500">
                  {t.monitor.noApprovedLeaves}
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {user.leaveRequests.slice(0, 6).map((lv) => (
                    <div
                      key={lv.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-surface-canvas/65 px-3 py-2 text-xs dark:border-slate-800 dark:bg-surface-darkCanvas"
                    >
                      <div className="min-w-0">
                        <p className="tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatDateRangeVi(lv.startDate, lv.endDate)}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {t.leaveTypes[lv.leaveType]}
                        </p>
                      </div>
                      <span className="tabular-nums shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {lv.totalDays} {t.requests.daysUnit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 rounded-xl border border-slate-200/80 bg-surface-canvas/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-surface-darkCanvas">
      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="text-sm font-semibold text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}
