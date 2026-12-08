import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ROLE_CODES } from "@/features/organization/types";
import { LoginForm } from "@/features/auth/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const currentUser = await getCurrentUser();
  if (currentUser) {
    redirect(
      currentUser.role.code === ROLE_CODES.EMPLOYEE ? "/requests" : "/approvals"
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <LoginForm />
    </main>
  );
}
