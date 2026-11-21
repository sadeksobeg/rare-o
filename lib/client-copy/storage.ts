import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export type ClientCopySuggestion = {
  key: string;
  ar?: string;
  en?: string;
  note?: string;
};

export type ClientCopySubmission = {
  updatedAt: string;
  contactName: string;
  contactNote: string;
  suggestions: ClientCopySuggestion[];
};

function rootDir(): string {
  const fromEnv = process.env.CLIENT_COPY_DATA_DIR?.trim();
  if (fromEnv) return fromEnv;
  // Persist on the media volume in production (docker-compose.prod.yml).
  return path.join(process.cwd(), "storage", "uploads", "_client-copy-review");
}

function filePath(): string {
  return path.join(rootDir(), "latest.json");
}

export async function readClientCopySubmission(): Promise<ClientCopySubmission | null> {
  try {
    const raw = await readFile(filePath(), "utf8");
    const parsed = JSON.parse(raw) as ClientCopySubmission;
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.suggestions)) return null;
    return {
      updatedAt: String(parsed.updatedAt || ""),
      contactName: String(parsed.contactName || ""),
      contactNote: String(parsed.contactNote || ""),
      suggestions: parsed.suggestions
        .filter((s) => s && typeof s.key === "string")
        .map((s) => ({
          key: String(s.key),
          ar: s.ar != null ? String(s.ar) : undefined,
          en: s.en != null ? String(s.en) : undefined,
          note: s.note != null ? String(s.note) : undefined,
        })),
    };
  } catch {
    return null;
  }
}

export async function writeClientCopySubmission(
  input: Omit<ClientCopySubmission, "updatedAt">
): Promise<ClientCopySubmission> {
  const dir = rootDir();
  await mkdir(dir, { recursive: true });
  const payload: ClientCopySubmission = {
    updatedAt: new Date().toISOString(),
    contactName: input.contactName.slice(0, 120),
    contactNote: input.contactNote.slice(0, 2000),
    suggestions: input.suggestions.slice(0, 2000).map((s) => ({
      key: String(s.key).slice(0, 200),
      ar: s.ar != null ? String(s.ar).slice(0, 8000) : undefined,
      en: s.en != null ? String(s.en).slice(0, 8000) : undefined,
      note: s.note != null ? String(s.note).slice(0, 1000) : undefined,
    })),
  };
  const target = filePath();
  const tmp = `${target}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(payload, null, 2), "utf8");
  await rename(tmp, target);
  // Keep a dated snapshot for audit / rollback of client edits.
  const stamp = payload.updatedAt.replace(/[:.]/g, "-");
  await writeFile(
    path.join(dir, `snapshot-${stamp}.json`),
    JSON.stringify(payload, null, 2),
    "utf8"
  );
  return payload;
}
