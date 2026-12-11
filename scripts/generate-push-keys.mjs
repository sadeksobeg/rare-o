#!/usr/bin/env node
/**
 * Prints a fresh VAPID key pair for team-channel notifications (Web Push).
 * Put the two lines in the server's .env (never in git), add
 * WEB_PUSH_SUBJECT="mailto:<a real contact address>", then restart.
 * Changing the keys later only means every device must turn notifications on again.
 *
 *   npm run push:keys
 */
import { generateKeyPairSync } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pub = publicKey.export({ format: "jwk" });
const priv = privateKey.export({ format: "jwk" });
const b = (s) => Buffer.from(s, "base64url");
const raw = Buffer.concat([Buffer.from([4]), b(pub.x), b(pub.y)]).toString("base64url");

console.log(`WEB_PUSH_PUBLIC_KEY="${raw}"`);
console.log(`WEB_PUSH_PRIVATE_KEY="${priv.d}"`);
