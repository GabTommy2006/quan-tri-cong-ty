import { redirect } from "next/navigation";
import { canUserApproveRequests, getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  redirect(canUserApproveRequests(currentUser) ? "/approvals" : "/requests");
}
