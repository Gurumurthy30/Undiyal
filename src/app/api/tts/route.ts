import { NextResponse } from "next/server";
import { z } from "zod";
import { synthesizeWithBulbul } from "@/lib/sarvam/tts";

export const runtime = "nodejs";
export const maxDuration = 30;

const ttsSchema = z.object({
  text: z.string().trim().min(1).max(8000),
  lang: z.enum(["en", "ta", "hi", "EN", "TA", "HI"]).optional().default("en"),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = ttsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please provide text to read aloud." },
      { status: 400 }
    );
  }

  const result = await synthesizeWithBulbul({
    text: parsed.data.text,
    lang: parsed.data.lang,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: result.code,
        message: result.message,
      },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      chunks: result.chunks,
      mimeType: result.mimeType,
      cached: result.cached,
    },
    { status: 200 }
  );
}
