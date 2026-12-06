/**
 * Staff roles / retainer / team-channel checks.
 *   npm run test:staff
 * Pure billing logic + DB invariants (exactly one owner path, unique paid month).
 * Writes only rows it creates under a throwaway admin and removes them after.
 */
import { readFileSync } from "node:fs";
import { PrismaClient, Prisma } from "@prisma/client";
import { billedMonths, isMonthKey, monthStatus } from "../lib/staff/billing";
import { isOnline, deviceLabel } from "../lib/staff/presence";

try {
  process.loadEnvFile(); // local .env; in production the container env is already set
} catch {
  /* no .env file */
}
const prisma = new PrismaClient();
let pass = 0;
let fail = 0;
function ok(cond: unknown, name: string) {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}`);
  }
}

async function main() {
  console.log("billing (pure)");
  ok(isMonthKey("2026-11") && !isMonthKey("2026-13") && !isMonthKey("26-1"), "month key validation");
  const ms = billedMonths(new Date(Date.UTC(2026, 9, 1)), new Date(Date.UTC(2027, 0, 15)));
  ok(ms.join(",") === "2026-10,2026-11,2026-12,2027-01", "months span year boundary");
  const now = new Date(Date.UTC(2026, 10, 22));
  ok(monthStatus("2026-11", true, 1, now) === "paid", "paid month");
  ok(monthStatus("2026-11", false, 25, now) === "due", "current month before due day = due");
  ok(monthStatus("2026-11", false, 20, now) === "due", "within 7-day grace = due");
  ok(monthStatus("2026-10", false, 1, now) === "overdue", "old unpaid month = overdue");
  ok(monthStatus("2026-12", false, 1, now) === "upcoming", "future month = upcoming");

  console.log("presence (pure)");
  const n = new Date();
  ok(isOnline(new Date(n.getTime() - 60_000), n), "seen 1 min ago = online");
  ok(!isOnline(new Date(n.getTime() - 3 * 60_000), n), "seen 3 min ago = offline");
  ok(!isOnline(null, n), "never seen = offline");
  ok(deviceLabel("Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/130 Safari/537") === "Chrome · Windows", "device label");

  console.log("source guards");
  const actions = readFileSync("app/staff-actions.ts", "utf8");
  for (const fn of ["createStaffAccountAction", "setAdminRoleAction", "saveStaffSubscriptionAction", "recordStaffPaymentAction"]) {
    const body = actions.slice(actions.indexOf(`function ${fn}`));
    const head = body.slice(0, body.indexOf("\n}\n"));
    ok(head.includes("supportOrFail()"), `${fn} is support-gated (client cannot call it)`);
    ok(head.includes("writeAdminAudit"), `${fn} writes the audit log`);
  }
  ok(actions.includes("mustChangePassword: true"), "new staff must change the temp password");
  ok(actions.includes('"lastOwner"'), "last owner cannot be demoted");
  ok(actions.includes('"lastSupport"'), "last support account cannot be demoted");
  ok(actions.includes('fail("self")'), "nobody changes their own role");
  ok(!actions.includes("requireOwnerSession"), "no owner-only gate left in staff actions");
  const plan = readFileSync("app/admin/(protected)/support-plan/page.tsx", "utf8");
  ok(plan.includes('=== "support"') && plan.includes("canManage ?"), "support plan: edit controls only for support");
  const consolePage = readFileSync("app/admin/(protected)/support/page.tsx", "utf8");
  ok(consolePage.includes('!== "support"'), "support console checks the role server-side");
  const route = readFileSync("app/api/admin/presence/route.ts", "utf8");
  ok(route.includes("getAdminSession") && route.includes('!== "support"'), "presence API: session required, events only for support");
  ok(!/process\.env\[e\.name\]\s*[,}]/.test(readFileSync("lib/staff/health.ts", "utf8")), "health lists env names only, never values");
  const login = readFileSync("app/actions.ts", "utf8");
  ok(login.includes("recordAdminLogin(admin.id)"), "sign-in records a presence event");

  console.log("database");
  const owners = await prisma.adminUser.count({ where: { role: "owner" } });
  const admins = await prisma.adminUser.count();
  ok(admins === 0 || owners >= 1, "an owner exists when admins exist");

  const tmp = await prisma.adminUser.create({
    data: { email: `staff-check-${Date.now()}@example.invalid`, name: "check", passwordHash: "x", role: "support" },
  });
  try {
    const sub = await prisma.staffSubscription.create({
      data: { adminId: tmp.id, monthlyFee: new Prisma.Decimal("125.00"), startDate: new Date(Date.UTC(2026, 10, 1)) },
    });
    ok(Number(sub.monthlyFee) === 125 && sub.currency === "USD", "retainer stores 125 USD");
    await prisma.staffPayment.create({
      data: { subscriptionId: sub.id, periodMonth: "2026-11", amount: new Prisma.Decimal("125"), paidAt: new Date() },
    });
    let dup = false;
    try {
      await prisma.staffPayment.create({
        data: { subscriptionId: sub.id, periodMonth: "2026-11", amount: new Prisma.Decimal("125"), paidAt: new Date() },
      });
    } catch (e) {
      dup = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
    }
    ok(dup, "same month cannot be paid twice");
    const ev = await prisma.adminPresenceEvent.create({ data: { adminId: tmp.id, kind: "online" } });
    ok(ev.kind === "online", "presence event stored");
    await prisma.adminPresenceEvent.delete({ where: { id: ev.id } });
    const msg = await prisma.staffMessage.create({ data: { authorId: tmp.id, body: "check", kind: "issue" } });
    ok(msg.kind === "issue", "team channel message stored");
    await prisma.staffMessage.delete({ where: { id: msg.id } });
    await prisma.staffPayment.deleteMany({ where: { subscriptionId: sub.id } });
    await prisma.staffSubscription.delete({ where: { id: sub.id } });
  } finally {
    await prisma.adminUser.delete({ where: { id: tmp.id } });
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
