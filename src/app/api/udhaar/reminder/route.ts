import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import {
  buildUpiPayLink,
  draftUdhaarReminderMessage,
  isInReminderCooldown,
  isQuietHoursIST,
} from "@/lib/udhaar/guardrails";

export const runtime = "nodejs";

const reminderSchema = z.object({
  payeeName: z.string().trim().min(1).max(120),
  amountPaise: z.number().int().positive(),
  upiId: z.string().trim().max(120).optional().default(""),
  merchantName: z.string().trim().min(1).max(120).optional().default("Ramesh Kirana"),
  tone: z.enum(["GENTLE", "FIRM"]).optional().default("GENTLE"),
  lang: z.enum(["en", "ta", "hi"]).optional().default("en"),
  lastRemindedAt: z.string().optional().nullable(),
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

  const parsed = reminderSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid reminder request.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { payeeName, amountPaise, upiId, merchantName, tone, lang, lastRemindedAt } =
    parsed.data;

  const isQuietHours = isQuietHoursIST();
  const inCooldown = isInReminderCooldown(lastRemindedAt);

  const message = draftUdhaarReminderMessage({
    payeeName,
    amountPaise,
    merchantName,
    tone,
    lang,
  });

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  let upiLink = "";
  let qrDataUrl = "";
  if (upiId.trim().length > 0) {
    upiLink = buildUpiPayLink({
      upiId,
      merchantName,
      amountPaise,
      note: "Udhaar settlement",
    });

    qrDataUrl = await QRCode.toDataURL(upiLink, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
      color: {
        dark: "#111827",
        light: "#FFFFFF",
      },
    });
  }

  return NextResponse.json(
    {
      ok: true,
      message,
      qrDataUrl,
      upiLink,
      whatsappUrl,
      isQuietHours,
      inCooldown,
    },
    { status: 200 }
  );
}
