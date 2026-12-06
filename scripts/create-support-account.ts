/**
 * Bootstrap a "support" (developer company) admin account from the server.
 *   npx tsx scripts/create-support-account.ts <email> "<name>"
 *
 * The client (owner/admin) cannot create accounts from the UI, so the first
 * support account is created here; after that, support creates the rest
 * from /admin/team. If the email already exists, the account is promoted to
 * support and gets a fresh temporary password.
 * The temporary password is printed to this terminal only and must be
 * changed at first sign-in. Writes an audit row (staff.create_cli).
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile(); // local .env; in production the container env is already set
} catch {
  /* no .env file */
}
const prisma = new PrismaClient();

function tempPassword(length = 16): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i]! % alphabet.length]!;
  return out;
}

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const name = process.argv[3]?.trim() || "RARE OUD Support";
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error('Usage: npx tsx scripts/create-support-account.ts <email> "<name>"');
    process.exitCode = 2;
    return;
  }
  const password = tempPassword();
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  const admin = existing
    ? await prisma.adminUser.update({
        where: { id: existing.id },
        data: { role: "support", name, passwordHash, mustChangePassword: true, passwordChangedAt: new Date() },
      })
    : await prisma.adminUser.create({
        data: { email, name, role: "support", passwordHash, mustChangePassword: true },
      });
  await prisma.adminAuditLog.create({
    data: {
      adminId: null,
      action: "staff.create_cli",
      target: `admin:${admin.id}`,
      metaJson: JSON.stringify({ email, role: "support", promoted: Boolean(existing) }),
      ip: "cli",
    },
  });
  console.log(`${existing ? "Promoted" : "Created"} support account ${email}.`);
  console.log("Temporary password (shown once, change at first sign-in):");
  console.log(password);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
