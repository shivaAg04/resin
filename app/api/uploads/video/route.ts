import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { presignPublicUpload } from "@/lib/r2/server";

// Admin-only: hands back a signed URL so the browser uploads the video
// straight to R2 (videos are far bigger than an API route body allows).
const MAX_BYTES = 100 * 1024 * 1024;
const TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { contentType?: string; size?: number };
  const ext = TYPES[body.contentType ?? ""];
  if (!ext) return NextResponse.json({ error: "Please upload an MP4, MOV or WEBM video." }, { status: 400 });
  if (!body.size || body.size > MAX_BYTES) {
    return NextResponse.json({ error: "Video must be under 100 MB." }, { status: 413 });
  }

  const upload = await presignPublicUpload("reels", `${crypto.randomUUID()}.${ext}`);
  return NextResponse.json(upload);
}
