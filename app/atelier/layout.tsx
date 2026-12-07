import "../globals.css";
import { MotionProvider } from "@/components/motion/provider";

/** Private dossier — full motion surface, same globals as the rest of the app. */
export default function AtelierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MotionProvider surface="storefront">{children}</MotionProvider>;
}
