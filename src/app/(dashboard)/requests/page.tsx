import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { isSystemAdmin, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getMyLeaveRequests } from "@/features/leave-requests/server/queries";
import { MyRequestsTable } from "@/features/leave-requests/components/MyRequestsTable";

export default async function MyRequestsPage() {
  const [currentUser, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);

  if (isSystemAdmin(currentUser)) {
    redirect("/admin/organization");
  }
  const requests = await getMyLeaveRequests(currentUser.id);
  const t = getMessages(lang);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.requests.title}
        </h1>

        <Link
          href="/requests/new"
          className="inline-flex items-center gap-2.5 rounded-xl bg-[#18181B] px-5 py-3 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#0F766E] hover:shadow-lg dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
        >
          <Plus className="h-5 w-5" />
          <span>{t.requests.newButton}</span>
        </Link>
      </div>

      <MyRequestsTable requests={requests} lang={lang} />
    </div>
  );
}
