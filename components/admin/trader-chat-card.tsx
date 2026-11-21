import { Card, CardHeader } from "@/components/ui-kit";
import { TraderChatActions, type TraderChatLinks } from "@/components/admin/trader-chat-actions";
import { prisma } from "@/lib/db/prisma";
import { normalizePhoneDigits } from "@/lib/validation/customer-identity";
import { ensureTraderConversation } from "@/lib/whatsapp/messaging/trader-channel";

function digitsFromJid(remoteJid: string | null | undefined): string {
  const raw = (remoteJid ?? "").split("@")[0] ?? "";
  return normalizePhoneDigits(raw);
}

/** Platform inbox link plus a WhatsApp deep link for this trader, when a phone exists. */
export async function loadTraderChatLinks(
  traderId: string,
  opts?: { reference?: string; contextLabel?: string }
): Promise<TraderChatLinks> {
  const trader = await prisma.traderAccount.findUnique({
    where: { id: traderId },
    select: { phone: true },
  });
  let platformHref: string | null = null;
  let convPhone = "";
  try {
    const conv = await ensureTraderConversation(traderId);
    platformHref = `/admin/inbox/${conv.id}`;
    const full = await prisma.whatsAppConversation.findUnique({
      where: { id: conv.id },
      select: { participantE164: true, remoteJid: true },
    });
    convPhone =
      normalizePhoneDigits(full?.participantE164 ?? "") ||
      digitsFromJid(full?.remoteJid);
  } catch {
    platformHref = null;
  }
  const digits =
    normalizePhoneDigits(trader?.phone ?? "") ||
    (convPhone.length >= 8 ? convPhone : "");
  let waHref: string | null = null;
  if (digits.length >= 8) {
    const ref = (opts?.reference ?? "").trim();
    const label = (opts?.contextLabel ?? "طلب").trim();
    if (ref) {
      const text = [
        "RARE OUD",
        `${label}: ${ref}`,
        "نحتاج متابعة هذا الطلب معك.",
      ].join("\n");
      waHref = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
    } else {
      waHref = `https://wa.me/${digits}`;
    }
  }
  return { platformHref, waHref };
}

export async function TraderChatCard({
  traderId,
  traderName,
  links,
  reference,
  contextLabel = "وساطة",
}: {
  traderId: string;
  traderName: string;
  links?: TraderChatLinks;
  reference?: string;
  contextLabel?: string;
}) {
  const resolved =
    links ??
    (await loadTraderChatLinks(traderId, { reference, contextLabel }));
  return (
    <Card padded={false}>
      <CardHeader title="التواصل مع التاجر" />
      <div className="rad-cb2">
        <TraderChatActions
          links={resolved}
          lead={`أكمل الاتفاق مع ${traderName} من هنا، خاصة أمور الدفع. اختر المنصة أو واتساب — الزر الواحد يفتح المحادثة${reference ? ` مع ذكر ${reference}` : ""}.`}
        />
      </div>
    </Card>
  );
}
