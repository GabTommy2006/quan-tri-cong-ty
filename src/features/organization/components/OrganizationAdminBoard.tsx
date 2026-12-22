"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Save,
  Unlock,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import {
  createDepartmentAction,
  createRoleAction,
  createUserAction,
  resetUserPasswordAction,
  toggleUserActiveAction,
  updateDepartmentAction,
  updateRoleAction,
  updateUserAssignmentAction,
} from "../actions";
import {
  ROLE_CODES,
  SYSTEM_ROLE_CODES,
  TOP_PRIVILEGED_ROLE_CODES,
} from "../types";
import type { OrganizationAdminData } from "../server/queries";

interface OrganizationAdminBoardProps {
  currentUserId: string;
  currentUserRoleCode: string;
  data: OrganizationAdminData;
  lang: Locale;
}

type AdminTab = "USERS" | "DEPARTMENTS" | "ROLES";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function OrganizationAdminBoard({
  currentUserId,
  currentUserRoleCode,
  data,
  lang,
}: OrganizationAdminBoardProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const canManageTopPrivileged = TOP_PRIVILEGED_ROLE_CODES.has(
    currentUserRoleCode
  );
  const assignableRoles = canManageTopPrivileged
    ? data.roles
    : data.roles.filter((r) => !TOP_PRIVILEGED_ROLE_CODES.has(r.code));
  const defaultNewRole =
    assignableRoles.find((r) => r.code === ROLE_CODES.EMPLOYEE) ??
    assignableRoles.find((r) => r.code !== ROLE_CODES.ADMIN) ??
    assignableRoles[0];

  const [activeTab, setActiveTab] = useState<AdminTab>("USERS");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form tạo Nhân sự mới
  const [newEmpCode, setNewEmpCode] = useState("");
  const [newEmpName, setNewEmpName] = useState("");
  const [newEmpEmail, setNewEmpEmail] = useState("");
  const [newEmpPassword, setNewEmpPassword] = useState("123456");
  const [newEmpDeptId, setNewEmpDeptId] = useState(data.departments[0]?.id ?? "");
  const [newEmpRoleId, setNewEmpRoleId] = useState(defaultNewRole?.id ?? "");

  // Form tạo Phòng ban mới
  const [newDeptCode, setNewDeptCode] = useState("");
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptParentId, setNewDeptParentId] = useState("");

  // Form tạo Chức vụ mới
  const [newRoleCode, setNewRoleCode] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleLevel, setNewRoleLevel] = useState("2");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  function showResult(result: { success: boolean; message?: string; error?: string }) {
    if (result.success) {
      setFeedback({ type: "success", text: result.message ?? "OK" });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: result.error ?? "Error" });
    }
  }

  function handleCreateUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createUserAction({
        employeeCode: newEmpCode,
        name: newEmpName,
        email: newEmpEmail,
        password: newEmpPassword,
        departmentId: newEmpDeptId,
        roleId: newEmpRoleId,
      });
      showResult(res);
      if (res.success) {
        setNewEmpCode("");
        setNewEmpName("");
        setNewEmpEmail("");
        setNewEmpPassword("123456");
      }
    });
  }

  function handleCreateDepartment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createDepartmentAction({
        code: newDeptCode,
        name: newDeptName,
        parentId: newDeptParentId || null,
      });
      showResult(res);
      if (res.success) {
        setNewDeptCode("");
        setNewDeptName("");
        setNewDeptParentId("");
      }
    });
  }

  function handleCreateRole(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createRoleAction({
        code: newRoleCode,
        name: newRoleName,
        level: Number(newRoleLevel),
        description: newRoleDesc || null,
      });
      showResult(res);
      if (res.success) {
        setNewRoleCode("");
        setNewRoleName("");
        setNewRoleLevel("2");
        setNewRoleDesc("");
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#0F766E] disabled:opacity-60 dark:border-slate-700 dark:bg-[#111110] dark:text-white dark:placeholder:text-slate-500";

  return (
    <div className="space-y-6">
      {/* Banner thông báo kết quả */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm font-medium shadow-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50/95 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50/95 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
          )}
        >
          <span className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Close"
            className="rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Thanh chuyển 3 tab */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              key: "USERS" as const,
              label: t.organization.tabs.users,
              count: data.users.length,
              icon: Users,
            },
            {
              key: "DEPARTMENTS" as const,
              label: t.organization.tabs.departments,
              count: data.departments.length,
              icon: Building2,
            },
            {
              key: "ROLES" as const,
              label: t.organization.tabs.roles,
              count: data.roles.length,
              icon: Briefcase,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
                isSelected
                  ? "bg-[#18181B] text-white shadow-sm hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
                  : "bg-white/85 text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span
                className={cn(
                  "tabular-nums rounded-full px-2 py-0.5 text-xs",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: QUẢN LÝ NHÂN SỰ */}
      {activeTab === "USERS" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateUser}
            className="surface-card space-y-5 p-6 sm:p-7"
          >
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {t.organization.users.addHeading}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.employeeCode}
                </label>
                <input
                  type="text"
                  required
                  value={newEmpCode}
                  disabled={isPending}
                  onChange={(e) => setNewEmpCode(e.target.value)}
                  placeholder="NV003"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={newEmpName}
                  disabled={isPending}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  placeholder="Nguyễn Minh Khôi"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.email}
                </label>
                <input
                  type="email"
                  required
                  value={newEmpEmail}
                  disabled={isPending}
                  onChange={(e) => setNewEmpEmail(e.target.value)}
                  placeholder="khoi.nm@congty.local"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newEmpPassword}
                  disabled={isPending}
                  onChange={(e) => setNewEmpPassword(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.users.department}
                </label>
                <CustomSelect
                  value={newEmpDeptId}
                  disabled={isPending}
                  ariaLabel={t.organization.users.department}
                  onChange={setNewEmpDeptId}
                  options={data.departments.map((d) => ({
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
                <CustomSelect
                  value={newEmpRoleId}
                  disabled={isPending}
                  ariaLabel={t.organization.users.role}
                  onChange={setNewEmpRoleId}
                  options={assignableRoles.map((r) => ({
                    value: r.id,
                    label: translateRoleName(r.code, r.name, lang),
                    badge: `${r.code} · L${r.level}`,
                  }))}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E] disabled:opacity-60 dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{t.organization.users.createButton}</span>
              </button>
            </div>
          </form>

          <div className="space-y-3.5">
            {data.users.map((user) => (
              <UserRowCard
                key={`${user.id}-${user.name}-${user.departmentId}-${user.roleId}-${user.isActive}`}
                user={user}
                isSelf={user.id === currentUserId}
                canManageTopPrivileged={canManageTopPrivileged}
                departments={data.departments}
                roles={data.roles}
                assignableRoles={assignableRoles}
                lang={lang}
                inputClass={inputClass}
                onResult={showResult}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 2: QUẢN LÝ PHÒNG BAN */}
      {activeTab === "DEPARTMENTS" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateDepartment}
            className="surface-card space-y-5 p-6 sm:p-7"
          >
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {t.organization.departments.addHeading}
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.departments.code}
                </label>
                <input
                  type="text"
                  required
                  value={newDeptCode}
                  disabled={isPending}
                  onChange={(e) => setNewDeptCode(e.target.value.toUpperCase())}
                  placeholder="MKT"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.departments.name}
                </label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  disabled={isPending}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="Phòng Marketing"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.departments.parent}
                </label>
                <CustomSelect
                  value={newDeptParentId}
                  disabled={isPending}
                  ariaLabel={t.organization.departments.parent}
                  onChange={setNewDeptParentId}
                  options={[
                    { value: "", label: t.organization.departments.noParent },
                    ...data.departments.map((d) => ({
                      value: d.id,
                      label: translateDepartmentName(d.code, d.name, lang),
                      badge: d.code,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E] disabled:opacity-60 dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{t.organization.departments.createButton}</span>
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {data.departments.map((dept) => (
              <DepartmentRowCard
                key={`${dept.id}-${dept.name}-${dept.parentId ?? ""}`}
                dept={dept}
                allDepartments={data.departments}
                lang={lang}
                inputClass={inputClass}
                onResult={showResult}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: QUẢN LÝ CHỨC VỤ */}
      {activeTab === "ROLES" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateRole}
            className="surface-card space-y-5 p-6 sm:p-7"
          >
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {t.organization.roles.addHeading}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.code}
                </label>
                <input
                  type="text"
                  required
                  value={newRoleCode}
                  disabled={isPending}
                  onChange={(e) => setNewRoleCode(e.target.value.toUpperCase())}
                  placeholder="TK"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.name}
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  disabled={isPending}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Trưởng khối"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.level}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={99}
                  value={newRoleLevel}
                  disabled={isPending}
                  onChange={(e) => setNewRoleLevel(e.target.value)}
                  className={cn(inputClass, "tabular-nums")}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.description}
                </label>
                <input
                  type="text"
                  value={newRoleDesc}
                  disabled={isPending}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Quản lý cấp khối"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E] disabled:opacity-60 dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{t.organization.roles.createButton}</span>
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {data.roles.map((role) => (
              <RoleRowCard
                key={`${role.id}-${role.name}-${role.level}-${role.description ?? ""}`}
                role={role}
                lang={lang}
                inputClass={inputClass}
                onResult={showResult}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ==========================================
// SUB-COMPONENTS: TỪNG CARD CHỈNH SỬA TRỰC TIẾP
// ==========================================

function UserRowCard({
  user,
  isSelf,
  canManageTopPrivileged,
  departments,
  roles,
  assignableRoles,
  lang,
  inputClass,
  onResult,
}: {
  user: OrganizationAdminData["users"][number];
  isSelf: boolean;
  canManageTopPrivileged: boolean;
  departments: OrganizationAdminData["departments"];
  roles: OrganizationAdminData["roles"];
  assignableRoles: OrganizationAdminData["roles"];
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}) {
  const t = getMessages(lang);
  const [name, setName] = useState(user.name);
  const [departmentId, setDepartmentId] = useState(user.departmentId);
  const [roleId, setRoleId] = useState(user.roleId);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  const isTargetProtected =
    !canManageTopPrivileged && TOP_PRIVILEGED_ROLE_CODES.has(user.role.code);

  const visibleRoleOptions = isTargetProtected ? roles : assignableRoles;

  const isDirty =
    !isTargetProtected &&
    (name.trim() !== user.name ||
      departmentId !== user.departmentId ||
      roleId !== user.roleId);

  function handleSave() {
    startTransition(async () => {
      const res = await updateUserAssignmentAction({
        userId: user.id,
        name,
        departmentId,
        roleId,
      });
      onResult(res);
    });
  }

  function handleToggleActive() {
    startTransition(async () => {
      const res = await toggleUserActiveAction({
        userId: user.id,
        isActive: !user.isActive,
      });
      onResult(res);
    });
  }

  function handleResetPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(async () => {
      const res = await resetUserPasswordAction({
        userId: user.id,
        newPassword,
      });
      onResult(res);
      if (res.success) {
        setNewPassword("");
        setIsResettingPassword(false);
      }
    });
  }

  return (
    <div
      className={cn(
        "surface-card space-y-4 p-5",
        !user.isActive && "opacity-70"
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3.5 lg:w-64 lg:shrink-0">
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white",
            user.isActive ? "bg-[#0F766E]" : "bg-slate-400 dark:bg-slate-700"
          )}
        >
          {getInitials(user.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
              {user.employeeCode}
            </span>
            {isSelf ? (
              <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-bold text-teal-700 dark:bg-[#134E4A]/60 dark:text-teal-300">
                {t.organization.users.selfTag}
              </span>
            ) : null}
          </div>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {user.email}
          </p>
          <span
            className={cn(
              "mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold",
              user.isActive
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-rose-700 dark:text-rose-400"
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                user.isActive ? "bg-emerald-500" : "bg-rose-500"
              )}
            />
            {user.isActive
              ? t.organization.users.active
              : t.organization.users.inactive}
          </span>
        </div>
      </div>

      <div className="grid flex-1 gap-3 sm:grid-cols-3">
        <input
          type="text"
          value={name}
          disabled={isPending || isTargetProtected}
          onChange={(e) => setName(e.target.value)}
          aria-label={t.organization.users.fullName}
          className={inputClass}
        />

        <CustomSelect
          value={departmentId}
          disabled={isPending || isTargetProtected}
          ariaLabel={t.organization.users.department}
          onChange={setDepartmentId}
          options={departments.map((d) => ({
            value: d.id,
            label: translateDepartmentName(d.code, d.name, lang),
            badge: d.code,
          }))}
        />

        <CustomSelect
          value={roleId}
          disabled={isPending || isTargetProtected}
          ariaLabel={t.organization.users.role}
          onChange={setRoleId}
          options={visibleRoleOptions.map((r) => ({
            value: r.id,
            label: translateRoleName(r.code, r.name, lang),
            badge: `${r.code} · L${r.level}`,
          }))}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 lg:shrink-0">
        <button
          type="button"
          disabled={!isDirty || isPending || isTargetProtected}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D9488] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{t.organization.users.saveChanges}</span>
        </button>

        <button
          type="button"
          disabled={isPending || isTargetProtected}
          onClick={() => setIsResettingPassword((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F6F5F1] px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0F766E] hover:text-[#0F766E] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-[#111110] dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>{t.organization.users.resetPassword}</span>
        </button>

        <button
          type="button"
          disabled={isPending || isTargetProtected || (isSelf && user.isActive)}
          onClick={handleToggleActive}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            user.isActive
              ? "bg-[#FFE4E6] text-[#BE123C] hover:bg-[#E11D48] hover:text-white dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-[#E11D48] dark:hover:text-white"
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
      </div>
      </div>

      {isResettingPassword && !isTargetProtected ? (
        <form
          onSubmit={handleResetPassword}
          className="flex flex-wrap items-center gap-2.5 border-t border-slate-200/70 pt-3.5 dark:border-slate-800"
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
            className={cn(inputClass, "max-w-xs")}
          />
          <button
            type="submit"
            disabled={isPending || newPassword.length < 6}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#18181B] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-45 dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" />
            )}
            <span>{t.organization.users.confirmReset}</span>
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setIsResettingPassword(false);
              setNewPassword("");
            }}
            className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t.organization.users.cancelReset}
          </button>
        </form>
      ) : null}
    </div>
  );
}

function DepartmentRowCard({
  dept,
  allDepartments,
  lang,
  inputClass,
  onResult,
}: {
  dept: OrganizationAdminData["departments"][number];
  allDepartments: OrganizationAdminData["departments"];
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}) {
  const t = getMessages(lang);
  const [name, setName] = useState(dept.name);
  const [parentId, setParentId] = useState(dept.parentId ?? "");
  const [isPending, startTransition] = useTransition();

  const isDirty = name.trim() !== dept.name || parentId !== (dept.parentId ?? "");

  function handleSave() {
    startTransition(async () => {
      const res = await updateDepartmentAction({
        id: dept.id,
        name,
        parentId: parentId || null,
      });
      onResult(res);
    });
  }

  return (
    <div className="surface-card space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 dark:bg-[#134E4A]/50 dark:text-teal-300">
          {dept.code}
        </span>
        <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
          {dept._count.users} {t.organization.departments.memberCount}
        </span>
      </div>

      <div className="space-y-3">
        <input
          type="text"
          value={name}
          disabled={isPending}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />

        <CustomSelect
          value={parentId}
          disabled={isPending}
          ariaLabel={t.organization.departments.parent}
          onChange={setParentId}
          options={[
            { value: "", label: t.organization.departments.noParent },
            ...allDepartments
              .filter((d) => d.id !== dept.id)
              .map((d) => ({
                value: d.id,
                label: translateDepartmentName(d.code, d.name, lang),
                badge: d.code,
              })),
          ]}
        />
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!isDirty || isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D9488] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{t.organization.departments.saveButton}</span>
        </button>
      </div>
    </div>
  );
}

function RoleRowCard({
  role,
  lang,
  inputClass,
  onResult,
}: {
  role: OrganizationAdminData["roles"][number];
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}) {
  const t = getMessages(lang);
  const isSystemRole = SYSTEM_ROLE_CODES.has(role.code);
  const [name, setName] = useState(role.name);
  const [level, setLevel] = useState(String(role.level));
  const [description, setDescription] = useState(role.description ?? "");
  const [isPending, startTransition] = useTransition();

  const isDirty =
    name.trim() !== role.name ||
    (!isSystemRole && Number(level) !== role.level) ||
    description.trim() !== (role.description ?? "");

  function handleSave() {
    startTransition(async () => {
      const res = await updateRoleAction({
        id: role.id,
        name,
        level: isSystemRole ? role.level : Number(level),
        description: description || null,
      });
      onResult(res);
    });
  }

  return (
    <div className="surface-card space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 dark:bg-[#134E4A]/50 dark:text-teal-300">
            {role.code}
          </span>
          <span className="tabular-nums rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Level {role.level}
          </span>
          {isSystemRole ? (
            <span className="rounded-md bg-[#F6F5F1] px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-[#242422] dark:text-slate-400">
              {t.organization.roles.systemTag}
            </span>
          ) : null}
        </div>
        <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
          {role._count.users} {t.organization.roles.memberCount}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_96px]">
        <input
          type="text"
          value={name}
          disabled={isPending}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
        <input
          type="number"
          min={isSystemRole ? 0 : 1}
          max={99}
          value={level}
          disabled={isPending || isSystemRole}
          onChange={(e) => setLevel(e.target.value)}
          className={cn(inputClass, "tabular-nums")}
        />
      </div>

      <input
        type="text"
        value={description}
        disabled={isPending}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t.organization.roles.description}
        className={inputClass}
      />

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!isDirty || isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D9488] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{t.organization.roles.saveButton}</span>
        </button>
      </div>
    </div>
  );
}
