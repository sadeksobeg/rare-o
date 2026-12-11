import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { SniffedMedia } from "@/lib/catalog/media-sniff";

type AudioFormat = Extract<SniffedMedia, { kind: "audio" }>["format"];

/** Formats every current browser plays as they are. */
const KEEP: Partial<Record<AudioFormat, string>> = { mp3: "mp3", m4a: "m4a", ogg: "ogg" };
/** Stored as they are when the server has no ffmpeg. */
const RAW_EXT: Record<AudioFormat, string> = {
  mp3: "mp3",
  m4a: "m4a",
  aac: "aac",
  wav: "wav",
  ogg: "ogg",
  flac: "flac",
  webm: "webm",
};

function run(cmd: string, args: string[], timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(cmd, args, { stdio: "ignore", windowsHide: true });
    } catch {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve(false);
    }, timeoutMs);
    child.on("error", () => {
      clearTimeout(timer);
      resolve(false);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
  });
}

/**
 * Large or less common recordings (WAV, FLAC, raw AAC, WebM) become AAC in an
 * .m4a file, which plays everywhere and is a tenth of a WAV's size. ffmpeg is in
 * the production image; without it the file is kept as it came.
 */
export async function prepareProductAudio(
  buf: Buffer,
  format: AudioFormat
): Promise<{ buf: Buffer; ext: string }> {
  const keep = KEEP[format];
  if (keep) return { buf, ext: keep };

  const dir = await mkdtemp(path.join(tmpdir(), "ro-audio-"));
  const id = randomBytes(4).toString("hex");
  const input = path.join(dir, `${id}-in.${RAW_EXT[format]}`);
  const output = path.join(dir, `${id}-out.m4a`);
  try {
    await writeFile(input, buf);
    const ok = await run(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-vn", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output],
      90_000
    );
    if (ok) {
      const out = await readFile(output);
      if (out.length > 0) return { buf: out, ext: "m4a" };
    }
  } catch {
    /* keep the original below */
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
  return { buf, ext: RAW_EXT[format] };
}
