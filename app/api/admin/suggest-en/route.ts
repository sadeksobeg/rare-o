import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { suggestTranslation, type SuggestDir } from "@/lib/i18n/suggest-en";

export const dynamic = "force-dynamic";

/** Draft translation — API (not a Server Action) so edit forms are not remounted. */
export async function POST(request: Request) {
  try {
    await requireAdminSession();
  } catch {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }

  let text = "";
  let dir: SuggestDir = "ar-en";
  try {
    const body = (await request.json()) as { text?: unknown; dir?: unknown };
    text = typeof body.text === "string" ? body.text : "";
    if (body.dir === "en-ar" || body.dir === "ar-en") dir = body.dir;
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID" }, { status: 400 });
  }

  const result = await suggestTranslation(text, dir);
  return NextResponse.json(result);
}
