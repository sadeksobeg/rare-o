import { TraderMessageThread } from "@/components/trader/message-thread";
import { TraderContactCard } from "@/components/trader/contact-card";
import { prisma } from "@/lib/db/prisma";
import { requireTraderSession } from "@/lib/auth/trader-session";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  getTraderConversationCached,
  markTraderMessagesRead,
} from "@/lib/whatsapp/messaging/trader-channel";

export const dynamic = "force-dynamic";

export default async function TraderMessagesPage() {
  const session = await requireTraderSession();
  const { locale, dict } = await getRequestDictionary();
  const t = dict.trader;

  // Mark read first so this render (and the nav badge after refresh) see cleared state.
  await markTraderMessagesRead(session.sub);
  const me = await prisma.traderAccount.findUnique({
    where: { id: session.sub },
    select: { phone: true, phoneSubmitted: true, phoneRequestedAt: true, contactPreference: true },
  });
  const conversation = await getTraderConversationCached(session.sub);

  return (
    <section className="ro-portal-stagger flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.15rem] font-semibold leading-tight text-[color:var(--rad-tx)] sm:text-xl">
            {t.messagesTitle}
          </h1>
          <p className="mt-0.5 line-clamp-1 text-[12px] leading-snug text-[color:var(--rad-tx3)] sm:line-clamp-2 sm:text-[12.5px]">
            {t.messagesLead}
          </p>
        </div>
      </header>

      {me ? (
        <TraderContactCard
          key={`${me.phone}-${me.phoneSubmitted ?? ""}-${me.phoneRequestedAt?.getTime() ?? ""}`}
          phone={me.phone}
          submitted={me.phoneSubmitted}
          requested={Boolean(me.phoneRequestedAt)}
          preference={me.contactPreference}
          locale={locale}
        />
      ) : null}

      <TraderMessageThread
        messages={conversation?.messages ?? []}
        locale={locale}
        t={t}
      />
    </section>
  );
}
