import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** The obvious address is intentionally empty. The real gate is unlisted. */
export default function AdminLoginPage() {
  notFound();
}
