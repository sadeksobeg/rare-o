import { applyPhoneVisibility, stripPairingSecrets, viewerSeesFullPhones } from "@/lib/whatsapp/messaging/phone-visibility";
import { notFound } from "next/navigation";
import { RadContextPanel } from "@/components/admin/rad/inbox/context-panel";
import { RadThread } from "@/components/admin/rad/inbox/thread";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  getInboxConversation,
  getInboxHealthView,
  markConversationRead,
} from "@/lib/whatsapp/messaging/inbox";
import {
  getBusinessContextForConversation,
  listRecentLinkAudits,
  suggestCrmPartiesForConversation,
} from "@/lib/whatsapp/messaging/linking";

export default async function AdminWhatsAppConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { locale, dict } = await getRequestDictionary();
  const [raw, rawHealth, context, audits, suggestions, full] = await Promise.all([
    getInboxConversation(id),
    getInboxHealthView(),
    getBusinessContextForConversation(id),
    listRecentLinkAudits(id, 5),
    suggestCrmPartiesForConversation(id),
    viewerSeesFullPhones(),
  ]);
  if (!raw) notFound();
  const health = stripPairingSecrets(rawHealth, full);
  const conversation = applyPhoneVisibility(raw, full);

  // `full` is false only for support, which reads the inbox without touching
  // it: opening a conversation must not hide its unread messages from the owner.
  const readOnly = !full;
  if (!readOnly && conversation.unreadCount > 0) {
    await markConversationRead(conversation.id);
  }

  return (
    <>
      <RadThread
        key="thread"
        conversation={conversation}
        health={health}
        dict={dict}
        locale={locale}
        readOnly={readOnly}
      />
      <RadContextPanel
        key="context"
        conversation={conversation}
        context={context}
        suggestions={suggestions}
        audits={audits}
        dict={dict}
        locale={locale}
        readOnly={readOnly}
      />
    </>
  );
}
