import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminLoginScreen } from "@/components/auth/admin-login-screen";
import { adminLoginKeyMatches } from "@/lib/auth/admin-gate";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function HiddenAdminLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ returnTo?: string; notice?: string }>;
}) {
  const { key } = await params;
  if (!adminLoginKeyMatches(key)) notFound();
  return <AdminLoginScreen searchParams={searchParams} />;
}
