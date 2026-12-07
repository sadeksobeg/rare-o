/**
 * Static checks for owner voice silence gate + per-AdminUser 2FA + strong password.
 * Run: npx tsx scripts/owner-auth-voice-checks.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  checkNewPassword,
  isStrongPassword,
} from "../lib/auth/password-policy";
import { generateTotpSecret } from "../lib/auth/totp";
import {
  isNearSilentLevel,
  measureAudioBuffer,
  pickVoiceRecorderMime,
} from "../lib/whatsapp/messaging/voice-level";

function ok(cond: boolean, msg: string) {
  assert.equal(cond, true, msg);
  console.log("ok:", msg);
}

// --- voice ---
ok(isNearSilentLevel(0.001, 0.001), "near-silent low peak/rms blocked");
ok(!isNearSilentLevel(0.2, 0.05), "audible peak/rms allowed");

const silent = measureAudioBuffer({
  numberOfChannels: 1,
  length: 4,
  getChannelData: () => new Float32Array([0, 0, 0, 0]),
});
ok(isNearSilentLevel(silent.peak, silent.rms), "all-zero buffer near-silent");

const loud = measureAudioBuffer({
  numberOfChannels: 1,
  length: 4,
  getChannelData: () => new Float32Array([0.5, -0.4, 0.3, -0.2]),
});
ok(!isNearSilentLevel(loud.peak, loud.rms), "loud buffer allowed");

const mime = pickVoiceRecorderMime(
  (c) => c.startsWith("audio/webm") || c.startsWith("audio/ogg")
);
ok(
  typeof mime === "string" && mime.startsWith("audio/webm"),
  "prefer webm over ogg when both claimed"
);

const recorderSrc = readFileSync(
  path.join(process.cwd(), "components/admin/rad/inbox/voice-recorder.tsx"),
  "utf8"
);
ok(!recorderSrc.includes("Math.max(level, 0.08)"), "no fake waveform floor");
ok(recorderSrc.includes("pickVoiceRecorderMime"), "uses shared mime picker");
ok(recorderSrc.includes("voiceSilent"), "surfaces Arabic silent message key");

// --- password ---
ok(!isStrongPassword("short"), "short password weak");
ok(!isStrongPassword("abcdefghij"), "letters-only weak");
ok(!isStrongPassword("1234567890"), "digits-only weak");
ok(isStrongPassword("Abcdefgh12"), "letter+digit+len strong");
ok(
  checkNewPassword("Abcdefgh12", "Abcdefgh12", "TempPass99", "a@b.com") === null,
  "strong change accepted"
);
ok(
  checkNewPassword("abcdefghij", "abcdefghij", "TempPass99", "a@b.com") === "WEAK",
  "letters-only rejected"
);

// --- totp per account ---
const a = generateTotpSecret("support@rareoud.com", { role: "support" });
const b = generateTotpSecret("owner@rareoud.com", { role: "owner" });
ok(a.secret !== b.secret, "distinct secrets per enrollment");
ok(a.otpauthUrl.includes("support"), "support role in otpauth label");
ok(b.otpauthUrl.includes("owner"), "owner role in otpauth label");
ok(!a.otpauthUrl.includes(b.secret), "support otpauth does not embed owner secret");

const securitySrc = readFileSync(
  path.join(process.cwd(), "components/admin/security-settings.tsx"),
  "utf8"
);
ok(securitySrc.includes("disableAdminTotpAction"), "unlink wired to disable action");
ok(securitySrc.includes("cancelEnroll"), "cancel enroll clears pending secret");

const actionsSrc = readFileSync(
  path.join(process.cwd(), "app/actions.ts"),
  "utf8"
);
ok(actionsSrc.includes("mustChangePassword: admin.mustChangePassword"), "login carries mustChangePassword");
ok(actionsSrc.includes('action: "admin.totp.disabled"'), "disable totp audited");
ok(actionsSrc.includes("role: adminRow?.role"), "enroll labels by AdminUser role");

console.log("\nALL owner-auth-voice checks passed");
