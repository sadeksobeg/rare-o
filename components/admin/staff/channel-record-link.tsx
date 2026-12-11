import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import type { ChannelRefType } from "@/lib/staff/channel";

/**
 * On a record's page: "Team discussion (n)" — opens the team channel filtered
 * to this record, with the composer already linked to it.
 */
export async function ChannelRecordLink({
  type,
  id,
  label,
  locale,
}: {
  type: ChannelRefType;
  id: string;
  label: string;
  locale: string;
}) {
  const [count, open] = await Promise.all([
    prisma.staffMessage.count({ where: { refType: type, refId: id, deletedAt: null } }).catch(() => 0),
    prisma.staffMessage.count({ where: { refType: type, refId: id, deletedAt: null, kind: "issue" } }).catch(() => 0),
  ]);
  const ar = locale === "ar";
  const href = `/admin/channel?ref=${encodeURIComponent(`${type}:${id}`)}&label=${encodeURIComponent(label.slice(0, 120))}`;
  return (
    <p className="rad-chanlink">
      <Link href={href} prefetch={false}>
        <MessagesSquare width={15} height={15} strokeWidth={1.5} aria-hidden />
        {ar ? "نقاش الفريق" : "Team discussion"}
        {count ? <span className="rad-num">{count}</span> : null}
        {open ? <em>{ar ? `${open} مفتوحة` : `${open} open`}</em> : null}
      </Link>
    </p>
  );
}
