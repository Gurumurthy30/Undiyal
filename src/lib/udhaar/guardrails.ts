/**
 * Pure deterministic guardrails for polite udhaar reminders & NPCI UPI pay links.
 * ZERO AI imports, ZERO floating-point money math.
 */

import { assertIntegerPaise, formatINR } from "@/lib/math";

export type ReminderTone = "GENTLE" | "FIRM";
export type ReminderLang = "en" | "ta" | "hi";

export const COOLDOWN_HOURS = 72;
export const COOLDOWN_MS = COOLDOWN_HOURS * 60 * 60 * 1000;

/**
 * Formats integer paise strictly as a 2-decimal rupee string (e.g., 325050 -> "3250.50")
 * using integer division and remainder only.
 */
export function paiseToUpiAmountString(amountPaise: number): string {
  assertIntegerPaise(amountPaise, "amountPaise");
  if (amountPaise <= 0) {
    throw new RangeError("amountPaise must be greater than zero");
  }
  const whole = Math.trunc(amountPaise / 100);
  const rem = amountPaise % 100;
  return `${whole}.${String(rem).padStart(2, "0")}`;
}

/**
 * Builds an NPCI-compliant payer-initiated `upi://pay` link.
 */
export function buildUpiPayLink(input: {
  upiId: string;
  merchantName: string;
  amountPaise: number;
  note?: string;
}): string {
  const cleanUpi = input.upiId.trim();
  const cleanName = input.merchantName.trim() || "Undiyal User";
  const amount = paiseToUpiAmountString(input.amountPaise);
  const note = (input.note ?? "Udhaar settlement").trim();

  return (
    `upi://pay?pa=${encodeURIComponent(cleanUpi)}` +
    `&pn=${encodeURIComponent(cleanName)}` +
    `&am=${amount}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(note)}`
  );
}

/**
 * Extracts hours and minutes in Indian Standard Time (`Asia/Kolkata`).
 */
export function getISTMinutesSinceMidnight(now: Date = new Date()): number {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const hourPart = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minutePart = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const normalizedHour = hourPart === 24 ? 0 : hourPart;
  return normalizedHour * 60 + minutePart;
}

/**
 * Quiet-hours guardrail: returns `true` when IST time is outside 8:00 AM – 7:00 PM.
 * - 07:59 AM IST (479 min) -> true (flagged)
 * - 11:00 AM IST (660 min) -> false (allowed)
 * - 07:01 PM IST (1141 min) -> true (flagged)
 */
export function isQuietHoursIST(now: Date = new Date()): boolean {
  const minutes = getISTMinutesSinceMidnight(now);
  const startAllowed = 8 * 60; // 08:00 IST
  const endAllowed = 19 * 60; // 19:00 IST
  return minutes < startAllowed || minutes > endAllowed;
}

/**
 * 72-hour cooldown guardrail: returns `true` if `lastRemindedAt` is within the last 72 hours.
 */
export function isInReminderCooldown(
  lastRemindedAt?: string | null,
  now: Date = new Date()
): boolean {
  if (!lastRemindedAt) return false;
  const lastMs = new Date(lastRemindedAt).getTime();
  if (!Number.isFinite(lastMs)) return false;
  const diffMs = now.getTime() - lastMs;
  return diffMs >= 0 && diffMs < COOLDOWN_MS;
}

/**
 * Drafts a respectful, zero-threat, zero-shaming reminder message in EN / TA / HI.
 */
export function draftUdhaarReminderMessage(input: {
  payeeName: string;
  amountPaise: number;
  merchantName: string;
  tone: ReminderTone;
  lang: ReminderLang;
}): string {
  const amount = formatINR(input.amountPaise);
  const payee = input.payeeName.trim() || "Friend";
  const merchant = input.merchantName.trim() || "Ramesh Kirana";

  if (input.lang === "ta") {
    if (input.tone === "FIRM") {
      return `வணக்கம் ${payee}, ${merchant} கணக்கில் நிலுவையில் உள்ள ${amount} தொகையை விரைவில் முடிக்குமாறு கேட்டுக்கொள்கிறேன். ஏற்கனவே செலுத்திவிட்டீர்களா? தயவுசெய்து ஸ்கிரீன்ஷாட் பகிரவும். நன்றி.`;
    }
    return `வணக்கம் ${payee}, ${merchant} கணக்கில் உள்ள ${amount} தொகை குறித்த ஒரு மென்மையான நினைவூட்டல். வசதியான நேரத்தில் செலுத்துமாறு கேட்டுக்கொள்கிறேன். ஏற்கனவே செலுத்திவிட்டீர்களா? தயவுசெய்து ஸ்கிரீன்ஷாட் பகிரவும். நன்றி!`;
  }

  if (input.lang === "hi") {
    if (input.tone === "FIRM") {
      return `नमस्ते ${payee}, ${merchant} के खाते में बकाया राशि ${amount} का भुगतान कृपया जल्द पूरा कर दें। पहले ही भुगतान कर दिया है? कृपया स्क्रीनशॉट साझा करें। धन्यवाद।`;
    }
    return `नमस्ते ${payee}, ${merchant} के खाते में बकाया ${amount} की एक विनम्र याद दिला रहा हूँ। कृपया सुविधा अनुसार भुगतान कर दें। पहले ही भुगतान कर दिया है? कृपया स्क्रीनशॉट साझा करें। धन्यवाद!`;
  }

  if (input.tone === "FIRM") {
    return `Hello ${payee}, this is a polite follow-up regarding the pending balance of ${amount} with ${merchant}. Kindly arrange settlement soon. Already paid? Please share a screenshot. Thank you.`;
  }

  return `Hi ${payee}, just a gentle reminder about the pending balance of ${amount} with ${merchant}. Please settle it whenever convenient. Already paid? Please share a screenshot. Thank you!`;
}
