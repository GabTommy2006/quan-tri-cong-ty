import { redirect } from "next/navigation";
import {
  canUserManageOrganization,
  isSystemAdmin,
  requireCurrentUser,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getWorkflowAdminData } from "@/features/workflow/server/queries";
import { WorkflowAdminBoard } from "@/features/workflow/components/WorkflowAdminBoard";

export const dynamic = "force-dynamic";

export default async function WorkflowAdminPage() {
  const currentUser = await requireCurrentUser();
  if (!canUserManageOrganization(currentUser)) {
    redirect("/requests");
  }

  const [{ lang }, data] = await Promise.all([
    getUserPreferences(),
    getWorkflowAdminData(),
  ]);
  const t = getMessages(lang);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
        {t.workflows.title}
      </h1>

      <WorkflowAdminBoard
        data={data}
        isAdmin={isSystemAdmin(currentUser)}
        lang={lang}
      />
    </div>
  );
}
