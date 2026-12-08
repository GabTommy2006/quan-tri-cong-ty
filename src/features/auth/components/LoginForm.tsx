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
import { loginAction } from "../actions";

const DEMO_ACCOUNTS = [
  {
    name: "Nguyễn Văn An",
    email: "an.nv@congty.local",
    roleCode: "NV",
    roleName: "Nhân viên",
    department: "Phòng Kỹ thuật",
  },
  {
    name: "Trần Minh Tuấn",
    email: "tuan.tm@congty.local",
    roleCode: "TN",
    roleName: "Trưởng nhóm",
    department: "Phòng Kỹ thuật",
  },
  {
    name: "Lê Hoàng Nam",
    email: "nam.lh@congty.local",
    roleCode: "TP",
    roleName: "Trưởng phòng",
    department: "Phòng Kỹ thuật",
  },
  {
    name: "Phạm Thu Hà",
    email: "ha.pt@congty.local",
    roleCode: "PGD",
    roleName: "Phó Giám đốc",
    department: "Ban Giám đốc",
  },
  {
    name: "Võ Quốc Giám",
    email: "giam.vq@congty.local",
    roleCode: "GD",
    roleName: "Giám đốc",
    department: "Ban Giám đốc",
  },
  {
    name: "Đỗ Mai Linh",
    email: "linh.dm@congty.local",
    roleCode: "NV",
    roleName: "Nhân viên",
    department: "Hành chính - Nhân sự",
  },
];

interface LoginFormProps {
  showDemoAccounts: boolean;
}

export function LoginForm({ showDemoAccounts }: LoginFormProps) {
  const router = useRouter();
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
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-md shadow-slate-900/15">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-950">
              WorkFlow
            </p>
            <p className="text-xs font-medium text-slate-500">Cổng nội bộ</p>
          </div>
        </div>

        <h1 className="mt-8 text-3xl font-bold tracking-tight text-slate-950">
          Đăng nhập
        </h1>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-slate-700"
            >
              Email công ty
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
              placeholder="ten.nv@congty.local"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-blue-600 disabled:opacity-60"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-slate-700"
            >
              Mật khẩu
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
                placeholder="Nhập mật khẩu..."
                className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-4 pr-12 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-blue-600 disabled:opacity-60"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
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
            className="mt-2 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#0F172A] px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#1D4ED8] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                <span>Đăng nhập</span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* CARD PHẢI: Danh sách tài khoản mẫu bấm điền nhanh (chỉ hiện ở dev hoặc khi bật SHOW_DEMO_ACCOUNTS=true) */}
      {showDemoAccounts ? (
        <aside className="surface-card flex flex-col justify-between p-7 sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-950">
                Tài khoản thử nghiệm
              </h2>
              <span className="tabular-nums inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <KeyRound className="h-3.5 w-3.5 text-blue-600" />
                <span>123456</span>
              </span>
            </div>

            <div className="mt-4 space-y-2">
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
                        ? "border-blue-600 bg-blue-50/70 shadow-sm"
                        : "border-slate-200/80 bg-white/75 hover:border-slate-300 hover:bg-white"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-950">
                        {account.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {account.roleName} · {account.department}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold",
                        isSelected
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-700"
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
