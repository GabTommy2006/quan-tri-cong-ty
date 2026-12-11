import { redirect } from "next/navigation";
import { canUserApproveRequests, getCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { PreferencesToggle } from "@/components/layout/PreferencesToggle";
import { LoginForm } from "@/features/auth/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const [currentUser, { theme, lang }] = await Promise.all([
    getCurrentUser(),
    getUserPreferences(),
  ]);

  if (currentUser) {
    redirect(canUserApproveRequests(currentUser) ? "/approvals" : "/requests");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-5 py-10">
      <div className="fixed right-5 top-5 z-30">
        <PreferencesToggle initialTheme={theme} initialLang={lang} />
      </div>
      <LoginForm lang={lang} />
    </main>
  );
}
