/**
 * Sarvam Document AI client (`sarvam-vision-v1`, Parse mode).
 * Strictly NO password-protected PDF decryption and NO third-party AI SDKs.
 *
 * Lifecycle:
 *   1. Reject encrypted PDFs immediately before upload.
 *   2. Submit Parse job via `POST https://api.sarvam.ai/doc-ai/v1/job/parse`.
 *   3. Poll `GET /doc-ai/v1/job/{job_id}/status` with timeout handling.
 *   4. Download results from `GET /doc-ai/v1/job/{job_id}/results`.
 *   5. Call `DELETE /doc-ai/v1/job/{job_id}` in `finally` (best-effort cleanup).
 *   6. Structure messy extracted tables into normalized rows (via `sarvam-105b-conversations` JSON extraction),
 *      while ALL totals/reconciliation are computed strictly in deterministic code.
 */

import { parseRupeesToPaise } from "@/lib/ingest/csv";
import type { ParsedStatementRow } from "@/lib/ingest/types";
import { callSarvamChat, SARVAM_DEFAULT_MODEL } from "@/lib/sarvam/llm";

export const SARVAM_DOC_AI_BASE = "https://api.sarvam.ai/doc-ai/v1";
const POLL_INTERVAL_MS = 1500;
const MAX_POLL_ATTEMPTS = 24; // ~36 seconds timeout

export interface VisionParseSuccess {
  ok: true;
  rows: ParsedStatementRow[];
  openingBalancePaise?: number;
  closingBalancePaise?: number;
  warnings: string[];
}

export interface VisionParseFailure {
  ok: false;
  code:
    | "ENCRYPTED_PDF"
    | "MISSING_API_KEY"
    | "JOB_FAILED"
    | "TIMEOUT"
    | "PARSE_ERROR";
  status: number;
  message: string;
}

export type VisionParseResult = VisionParseSuccess | VisionParseFailure;

/**
 * Checks raw PDF bytes for standard PDF encryption dictionary marker (`/Encrypt`).
 * Never attempts to decrypt password-protected PDFs.
 */
export function isEncryptedPdf(buffer: Uint8Array): boolean {
  const sample = Buffer.from(buffer).toString("latin1");
  return /\/Encrypt\b/.test(sample);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function deleteDocAiJob(jobId: string, apiKey: string): Promise<void> {
  try {
    await fetch(`${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
      headers: { "api-subscription-key": apiKey },
      cache: "no-store",
    });
  } catch {
    // Best-effort deletion — never fail user response if endpoint is unsupported on tier
  }
}

/**
 * Parses an unencrypted bank/UPI PDF statement via Sarvam Document AI (`sarvam-vision-v1`).
 */
export async function parsePdfStatementWithVision(input: {
  fileBytes: Uint8Array;
  fileName: string;
}): Promise<VisionParseResult> {
  if (isEncryptedPdf(input.fileBytes)) {
    return {
      ok: false,
      code: "ENCRYPTED_PDF",
      status: 400,
      message:
        "This PDF is password-protected. Undiyal never asks for PDF passwords — please upload an unlocked PDF or export a CSV statement from your bank app.",
    };
  }

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      code: "MISSING_API_KEY",
      status: 503,
      message:
        "PDF OCR requires SARVAM_API_KEY in .env.local (sarvam-vision-v1). You can test CSV statements right now with zero API key.",
    };
  }

  let jobId: string | null = null;
  const warnings: string[] = [];

  try {
    // 1. Create Parse job with multipart form data
    const form = new FormData();
    const safeBuffer = Buffer.from(input.fileBytes);
    const blob = new Blob([safeBuffer], { type: "application/pdf" });
    form.append("file", blob, input.fileName || "statement.pdf");
    form.append("language", "en-IN");
    form.append("output_format", "md");

    const startRes = await fetch(`${SARVAM_DOC_AI_BASE}/job/parse`, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
      cache: "no-store",
    });

    const startJson = (await startRes.json().catch(() => null)) as {
      job_id?: string;
      message?: string;
      error?: { message?: string };
    } | null;

    if (!startRes.ok || !startJson?.job_id) {
      return {
        ok: false,
        code: "JOB_FAILED",
        status: startRes.status || 502,
        message:
          startJson?.error?.message ??
          startJson?.message ??
          "Sarvam Document AI could not start PDF parsing. Try uploading a CSV export instead.",
      };
    }

    jobId = startJson.job_id;

    // 2. Poll job status until terminal state
    let terminalState = "";
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
      const statusRes = await fetch(
        `${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}/status`,
        {
          headers: { "api-subscription-key": apiKey },
          cache: "no-store",
        }
      );

      const statusJson = (await statusRes.json().catch(() => null)) as {
        status?: string;
        job_state?: string;
      } | null;

      const state = (statusJson?.status ?? statusJson?.job_state ?? "").toLowerCase();
      if (
        state === "completed" ||
        state === "partially_completed" ||
        state === "failed" ||
        state === "rejected"
      ) {
        terminalState = state;
        break;
      }

      await sleep(POLL_INTERVAL_MS);
    }

    if (!terminalState) {
      return {
        ok: false,
        code: "TIMEOUT",
        status: 504,
        message:
          "PDF parsing timed out. Please try a shorter statement PDF or export a CSV file.",
      };
    }

    if (terminalState === "failed" || terminalState === "rejected") {
      return {
        ok: false,
        code: "JOB_FAILED",
        status: 422,
        message:
          "Sarvam Document AI could not parse this PDF. Please verify it is unlocked and readable, or upload a CSV.",
      };
    }

    if (terminalState === "partially_completed") {
      warnings.push("Some PDF pages could not be parsed completely. Please review rows carefully.");
    }

    // 3. Retrieve extracted results
    const resultsRes = await fetch(
      `${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}/results`,
      {
        headers: { "api-subscription-key": apiKey },
        cache: "no-store",
      }
    );

    const rawText = await resultsRes.text();
    if (!resultsRes.ok || !rawText.trim()) {
      return {
        ok: false,
        code: "PARSE_ERROR",
        status: 502,
        message: "Document AI completed but returned empty results.",
      };
    }

    // 4. Structure extracted tables via sarvam-105b-conversations (JSON only; math computed in code!)
    const extraction = await callSarvamChat({
      model: SARVAM_DEFAULT_MODEL,
      temperature: 0,
      maxTokens: 1500,
      messages: [
        {
          role: "system",
          content:
            'Extract bank statement transactions as strict JSON ONLY with no markdown fences: {"openingBalance":"string|null","closingBalance":"string|null","rows":[{"date":"YYYY-MM-DD","description":"string","amount":"1234.50","direction":"IN|OUT","refId":"string|null"}]}. Never calculate totals or invent rows.',
        },
        {
          role: "user",
          content: rawText.slice(0, 12000),
        },
      ],
    });

    if (!extraction.ok) {
      return {
        ok: false,
        code: "PARSE_ERROR",
        status: 502,
        message:
          "Extracted PDF text could not be structured into rows. Try exporting a CSV from your bank.",
      };
    }

    const cleanedJson = extraction.reply
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const structured = JSON.parse(cleanedJson) as {
      openingBalance?: string | null;
      closingBalance?: string | null;
      rows?: Array<{
        date?: string;
        description?: string;
        amount?: string | number;
        direction?: string;
        refId?: string | null;
      }>;
    };

    const rows: ParsedStatementRow[] = [];
    for (const r of structured.rows ?? []) {
      const amountPaise = parseRupeesToPaise(String(r.amount ?? ""));
      if (!r.date || !r.description || amountPaise === null || amountPaise <= 0) {
        continue;
      }
      rows.push({
        date: String(r.date).trim().slice(0, 10),
        description: String(r.description).trim(),
        amountPaise,
        direction: String(r.direction).toUpperCase() === "IN" ? "IN" : "OUT",
        refId: r.refId ? String(r.refId).trim() : null,
      });
    }

    if (rows.length === 0) {
      return {
        ok: false,
        code: "PARSE_ERROR",
        status: 422,
        message:
          "No transaction rows were detected in this PDF. Please try a CSV export.",
      };
    }

    const openingBalancePaise = structured.openingBalance
      ? (parseRupeesToPaise(structured.openingBalance) ?? undefined)
      : undefined;
    const closingBalancePaise = structured.closingBalance
      ? (parseRupeesToPaise(structured.closingBalance) ?? undefined)
      : undefined;

    return {
      ok: true,
      rows,
      openingBalancePaise,
      closingBalancePaise,
      warnings,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return {
      ok: false,
      code: "PARSE_ERROR",
      status: 500,
      message: `PDF ingestion failed: ${detail}`,
    };
  } finally {
    if (jobId) {
      await deleteDocAiJob(jobId, apiKey);
    }
  }
}
