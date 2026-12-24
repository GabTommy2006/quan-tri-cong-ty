"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  LogIn,
} from "lucide-react";
import { getMessages, type Locale } from "@/lib/i18n";
import { loginAction } from "../actions";

interface LoginFormProps {
  lang: Locale;
}

export function LoginForm({ lang }: LoginFormProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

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
    <div className="mx-auto w-full max-w-md">
      <section className="surface-card flex flex-col justify-center p-8 sm:p-10">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-ink text-white shadow-md shadow-slate-900/15 dark:bg-brand">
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
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600"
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
                className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-4 pr-12 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600"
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
            className="mt-2 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-surface-ink px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-brand hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 dark:bg-brand dark:hover:bg-brand-hover"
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
    </div>
  );
}
