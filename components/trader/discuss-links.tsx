import Link from "next/link";
import { MessageCircle, MessagesSquare } from "lucide-react";

/** Once a discussion has started both ways back into it stay on the page. */
export function DiscussLinks({
  whatsAppDeepLink,
  locale = "ar",
}: {
  whatsAppDeepLink: string | null;
  locale?: string;
}) {
  const en = locale === "en";
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Link href="/trader/messages" className="rad-btn rad-pri rad-sm inline-flex items-center gap-2">
        <MessagesSquare className="size-4" aria-hidden /> {en ? "Open the chat on the platform" : "فتح المحادثة على المنصة"}
      </Link>
      {whatsAppDeepLink ? (
        <a href={whatsAppDeepLink} target="_blank" rel="noopener noreferrer" className="rad-btn rad-gh rad-sm inline-flex items-center gap-2">
          <MessageCircle className="size-4" aria-hidden /> {en ? "Continue on WhatsApp" : "المتابعة على واتساب"}
        </a>
      ) : null}
    </div>
  );
}
