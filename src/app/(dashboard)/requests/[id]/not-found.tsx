import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";

export default async function RequestNotFoundPage() {
  const { lang } = await getUserPreferences();
  const t = getMessages(lang);

  return (
    <div className="surface-card px-6 py-16 text-center">
      <p className="text-base font-medium text-slate-900 dark:text-white">
        {t.detail.notFoundTitle}
      </p>
      <Link
        href="/requests"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 hover:text-teal-700 dark:text-teal-400"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.detail.notFoundBack}</span>
      </Link>
    </div>
  );
}
