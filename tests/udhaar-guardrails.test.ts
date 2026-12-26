import { describe, expect, it } from "vitest";
import {
  buildUpiPayLink,
  draftUdhaarReminderMessage,
  isInReminderCooldown,
  isQuietHoursIST,
  paiseToUpiAmountString,
} from "../src/lib/udhaar/guardrails";
import {
  cleanTextForTts,
  MAX_TTS_TOTAL_CHARS,
  splitIntoSpeechChunks,
} from "../src/lib/sarvam/tts";

describe("Day 4 Udhaar guardrails, UPI link & TTS sanitizer", () => {
  it("formats NPCI upi://pay link with exact 2-decimal rupee amount from integer paise", () => {
    expect(paiseToUpiAmountString(325000)).toBe("3250.00");
    expect(paiseToUpiAmountString(10050)).toBe("100.50");
    expect(paiseToUpiAmountString(5)).toBe("0.05");

    const link = buildUpiPayLink({
      upiId: "rameshkirana@okaxis",
      merchantName: "Ramesh Kirana",
      amountPaise: 325050,
    });

    expect(link).toBe(
      "upi://pay?pa=rameshkirana%40okaxis&pn=Ramesh%20Kirana&am=3250.50&cu=INR&tn=Udhaar%20settlement"
    );
  });

  it("enforces IST quiet hours (7:59 AM and 7:01 PM flagged; 11:00 AM allowed)", () => {
    // IST is UTC+05:30
    // 07:59 AM IST = 02:29 UTC
    expect(isQuietHoursIST(new Date("2026-12-26T02:29:00Z"))).toBe(true);
    // 08:00 AM IST = 02:30 UTC
    expect(isQuietHoursIST(new Date("2026-12-26T02:30:00Z"))).toBe(false);
    // 11:00 AM IST = 05:30 UTC
    expect(isQuietHoursIST(new Date("2026-12-26T05:30:00Z"))).toBe(false);
    // 07:00 PM IST = 13:30 UTC
    expect(isQuietHoursIST(new Date("2026-12-26T13:30:00Z"))).toBe(false);
    // 07:01 PM IST = 13:31 UTC
    expect(isQuietHoursIST(new Date("2026-12-26T13:31:00Z"))).toBe(true);
  });

  it("enforces 72-hour reminder cooldown accurately", () => {
    const now = new Date("2026-12-26T10:00:00Z");
    const h12Ago = new Date(now.getTime() - 12 * 3600 * 1000).toISOString();
    const h71Ago = new Date(now.getTime() - 71 * 3600 * 1000).toISOString();
    const h73Ago = new Date(now.getTime() - 73 * 3600 * 1000).toISOString();

    expect(isInReminderCooldown(h12Ago, now)).toBe(true);
    expect(isInReminderCooldown(h71Ago, now)).toBe(true);
    expect(isInReminderCooldown(h73Ago, now)).toBe(false);
    expect(isInReminderCooldown(null, now)).toBe(false);
  });

  it("drafts respectful multilingual reminder messages including amount & screenshot note", () => {
    const en = draftUdhaarReminderMessage({
      payeeName: "Suresh",
      amountPaise: 325000,
      merchantName: "Ramesh Kirana",
      tone: "GENTLE",
      lang: "en",
    });
    expect(en).toContain("₹3,250");
    expect(en).toContain("Already paid? Please share a screenshot.");

    const ta = draftUdhaarReminderMessage({
      payeeName: "சுரேஷ்",
      amountPaise: 325000,
      merchantName: "Ramesh Kirana",
      tone: "FIRM",
      lang: "ta",
    });
    expect(ta).toContain("₹3,250");

    const hi = draftUdhaarReminderMessage({
      payeeName: "सुरेश",
      amountPaise: 325000,
      merchantName: "Ramesh Kirana",
      tone: "GENTLE",
      lang: "hi",
    });
    expect(hi).toContain("₹3,250");
  });

  it("strips Markdown symbols, converts ₹ to 'rupees ', and chunks <= 450 chars", () => {
    const raw =
      "### Summary\n**Safe to Save:** `₹5,100`\n- Item 1\n- Item 2\n" +
      "Word ".repeat(400);
    const cleaned = cleanTextForTts(raw);
    expect(cleaned).not.toContain("###");
    expect(cleaned).not.toContain("**");
    expect(cleaned).not.toContain("`");
    expect(cleaned).toContain("rupees 5,100");
    expect(cleaned.length).toBeLessThanOrEqual(MAX_TTS_TOTAL_CHARS);
    const chunks = splitIntoSpeechChunks(cleaned, 450);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(450);
    }
  });
});
