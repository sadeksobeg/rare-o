/**
 * Recovery: issue a one-time temporary password for an admin account.
 *   npx tsx scripts/admin-reset-password.ts <email>
 *
 * - Sets mustChangePassword so the next sign-in forces a new password.
 * - Bumps passwordChangedAt, which signs that account out on every device.
 * - Does NOT touch 2FA (use scripts/clear-admin-totp.ts separately if the
 *   authenticator is lost too).
 * - Writes an audit row (admin.password.reset_cli).
 * The temporary password is printed to this terminal only — hand it over
 * through a secure channel and never paste it into chat, tickets or docs.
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
  if (!email) {
    console.error("Usage: npx tsx scripts/admin-reset-password.ts <email>");
    process.exitCode = 2;
    return;
  }
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin) {
    console.error(`No admin account for ${email}`);
    process.exitCode = 1;
    return;
  }
  const password = tempPassword();
  await prisma.adminUser.update({
    where: { id: admin.id },
    data: {
      passwordHash: await bcrypt.hash(password, 12),
      mustChangePassword: true,
      passwordChangedAt: new Date(),
    },
  });
  await prisma.adminAuditLog.create({
    data: {
      adminId: null,
      action: "admin.password.reset_cli",
      target: `admin:${admin.id}`,
      metaJson: JSON.stringify({ email }),
      ip: "cli",
    },
  });
  console.log(`Temporary password for ${email} (shown once):`);
  console.log(password);
  console.log("All existing sessions for this account are now signed out.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
