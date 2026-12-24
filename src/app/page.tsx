import { redirect } from "next/navigation";
import { getCurrentUser, getDefaultLandingRoute } from "@/lib/session";
import { DatabaseSetupNotice } from "@/components/layout/DatabaseSetupNotice";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  let currentUser = null;

  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return <DatabaseSetupNotice reason="CONNECTION_FAILED" detail={message} />;
  }

  if (!currentUser) {
    redirect("/login");
  }

  redirect(getDefaultLandingRoute(currentUser));
}
