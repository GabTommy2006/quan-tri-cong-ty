"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import { loginAction } from "../actions";

const DEMO_ACCOUNTS = [
  {
    name: "Nguyễn Đức Toàn",
    email: "toan.nd@congty.local",
    roleCode: "NV",
    roleName: "Nhân viên",
    deptCode: "TECH",
    department: "Phòng Kỹ thuật",
  },
  {
    name: "Trần Khánh Duy",
    email: "duy.tk@congty.local",
    roleCode: "NV",
    roleName: "Nhân viên",
    deptCode: "HR",
    department: "Hành chính - Nhân sự",
  },
  {
    name: "Phạm Thùy Trúc Anh",
    email: "anh.ptt@congty.local",
    roleCode: "TN",
    roleName: "Trưởng nhóm",
    deptCode: "TECH",
    department: "Phòng Kỹ thuật",
  },
  {
    name: "Võ Công Đạt",
    email: "dat.vc@congty.local",
    roleCode: "TN",
    roleName: "Trưởng nhóm",
    deptCode: "HR",
    department: "Hành chính - Nhân sự",
  },
  {
    name: "Nguyễn Phúc Vỉnh",
    email: "vinh.np@congty.local",
    roleCode: "TP",
    roleName: "Trưởng phòng",
    deptCode: "TECH",
    department: "Phòng Kỹ thuật",
  },
  {
    name: "Nguyễn Hồng Minh Anh",
    email: "anh.nhm@congty.local",
    roleCode: "TP",
    roleName: "Trưởng phòng",
    deptCode: "HR",
    department: "Hành chính - Nhân sự",
  },
  {
    name: "Nguyễn Lê Khánh Quỳnh",
    email: "quynh.nlk@congty.local",
    roleCode: "PGD",
    roleName: "Phó Giám đốc",
    deptCode: "BOD",
    department: "Ban Giám đốc",
  },
  {
    name: "Hoàng Ngô Anh Dũng",
    email: "dung.hna@congty.local",
    roleCode: "PGD",
    roleName: "Phó Giám đốc",
    deptCode: "BOD",
    department: "Ban Giám đốc",
  },
  {
    name: "Lê Huỳnh Thảo Uyên",
    email: "uyen.lht@congty.local",
    roleCode: "GD",
    roleName: "Giám đốc",
    deptCode: "BOD",
    department: "Ban Giám đốc",
  },
];

interface LoginFormProps {
  showDemoAccounts: boolean;
  lang: Locale;
}

export function LoginForm({ showDemoAccounts, lang }: LoginFormProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleQuickFill(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("123456");
    setErrorMessage(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await loginAction({ email, password });

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      const target = result.data?.redirectTo ?? "/requests";
      router.push(target);
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "w-full items-stretch gap-7",
        showDemoAccounts
          ? "grid max-w-5xl lg:grid-cols-[1.15fr_1fr]"
          : "mx-auto max-w-md"
      )}
    >
      {/* CARD TRÁI: Form đăng nhập chính */}
      <section className="surface-card flex flex-col justify-center p-8 sm:p-10">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#18181B] text-white shadow-md shadow-slate-900/15 dark:bg-[#0F766E]">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
              WorkFlow
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.brandSubtitle}
            </p>
          </div>
        </div>

        <h1 className="mt-8 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.login.title}
        </h1>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              {t.login.emailLabel}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              disabled={isPending}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.login.emailPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#0F766E] disabled:opacity-60 dark:border-slate-700 dark:bg-[#111110] dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              {t.login.passwordLabel}
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                disabled={isPending}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.login.passwordPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-4 pr-12 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#0F766E] disabled:opacity-60 dark:border-slate-700 dark:bg-[#111110] dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-2 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#18181B] px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#0F766E] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
          >
            {isPending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{t.login.submitting}</span>
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                <span>{t.login.submit}</span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* CARD PHẢI: Danh sách tài khoản mẫu bấm điền nhanh */}
      {showDemoAccounts ? (
        <aside className="surface-card flex flex-col justify-between p-7 sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                {t.login.demoAccountsTitle}
              </h2>
              <span className="tabular-nums inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-[#1E293B] dark:text-slate-200">
                <KeyRound className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                <span>123456</span>
              </span>
            </div>

            <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
              {DEMO_ACCOUNTS.map((account) => {
                const isSelected = email.toLowerCase() === account.email;

                return (
                  <button
                    key={account.email}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleQuickFill(account.email)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all",
                      isSelected
                        ? "border-[#0F766E] bg-teal-50/70 shadow-sm dark:border-teal-500 dark:bg-[#134E4A]/40"
                        : "border-slate-200/80 bg-white/75 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-[#111110]/60 dark:hover:border-slate-700 dark:hover:bg-[#21211F]"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-950 dark:text-white">
                        {account.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {translateRoleName(account.roleCode, account.roleName, lang)}{" "}
                        ·{" "}
                        {translateDepartmentName(
                          account.deptCode,
                          account.department,
                          lang
                        )}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold",
                        isSelected
                          ? "bg-[#0F766E] text-white"
                          : "bg-slate-100 text-slate-700 dark:bg-[#1E293B] dark:text-slate-300"
                      )}
                    >
                      {account.roleCode}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
