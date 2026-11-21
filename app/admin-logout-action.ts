"use server";

import { redirect } from "next/navigation";
import { clearAdminSessionCookie } from "@/lib/auth/admin-session";
import { adminLoginPath } from "@/lib/auth/admin-gate";

export async function adminLogoutAction(): Promise<void> {
  await clearAdminSessionCookie();
  redirect(adminLoginPath());
}
