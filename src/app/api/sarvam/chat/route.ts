import { NextResponse } from "next/server";
import { z } from "zod";
import { callSarvamChat, SARVAM_DEFAULT_MODEL } from "@/lib/sarvam/llm";

const chatRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(1000).optional(),
  language: z.enum(["EN", "TA", "HI"]).optional().default("EN"),
});

const DEFAULT_PROMPTS: Record<"EN" | "TA" | "HI", string> = {
  EN: "Give one crisp, practical 1-sentence saving habit tip for a small kirana shop household in India. No investment advice.",
  TA: "சிறிய மளிகைக் கடை குடும்பத்திற்கு பணம் சேமிக்க 1 சுருக்கமான நடைமுறை டிப்ஸ் தமிழில் கொடுங்கள். முதலீட்டு ஆலோசனை வேண்டாம்.",
  HI: "एक छोटे किराना दुकान वाले परिवार के लिए पैसे बचाने की 1 सरल व्यावहारिक सलाह हिंदी में दें। निवेश की सलाह न दें।",
};

const SYSTEM_PROMPT =
  "You are Undiyal (உண்டியல்), a warm, concise money-saving coach for Indian households and kirana shops. Strictly never invent numbers or give investment recommendations or financial product advice.";

export async function POST(request: Request) {
  let rawBody: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { language } = parsed.data;
  const userPrompt = parsed.data.prompt ?? DEFAULT_PROMPTS[language];

  const result = await callSarvamChat({
    model: SARVAM_DEFAULT_MODEL,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.4,
    maxTokens: 180,
  });

  if (!result.ok) {
    if (result.code === "MISSING_API_KEY") {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          code: result.code,
          model: SARVAM_DEFAULT_MODEL,
          message: result.message,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        configured: true,
        code: result.code,
        model: SARVAM_DEFAULT_MODEL,
        message: result.message,
      },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      configured: true,
      model: result.model,
      reply: result.reply,
      usage: result.usage,
    },
    { status: 200 }
  );
}
