import Link from "next/link";
import { MessageCircle, MessagesSquare } from "lucide-react";

/** Once a discussion has started both ways back into it stay on the page. */
export function DiscussLinks({ whatsAppDeepLink }: { whatsAppDeepLink: string | null }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Link href="/trader/messages" className="rad-btn rad-pri rad-sm inline-flex items-center gap-2">
        <MessagesSquare className="size-4" aria-hidden /> فتح المحادثة على المنصة
      </Link>
      {whatsAppDeepLink ? (
        <a href={whatsAppDeepLink} target="_blank" rel="noopener noreferrer" className="rad-btn rad-gh rad-sm inline-flex items-center gap-2">
          <MessageCircle className="size-4" aria-hidden /> المتابعة على واتساب
        </a>
      ) : null}
    </div>
  );
}
