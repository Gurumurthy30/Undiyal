/**
 * Deterministic CSV statement parser powered by `papaparse`.
 * ZERO floating-point money math: all rupee strings are parsed into integer paise via string ops.
 */

import Papa from "papaparse";
import type { ParsedStatementRow } from "@/lib/ingest/types";

export interface CsvParseResult {
  rows: ParsedStatementRow[];
  openingBalancePaise: number;
  closingBalancePaise: number;
  warnings: string[];
}

/**
 * Strictly parses a rupee string (e.g. "₹1,250.50", "1450", "(200.00)", "-50.25")
 * into non-negative integer paise without floating-point arithmetic.
 */
export function parseRupeesToPaise(raw: string | null | undefined): number | null {
  if (!raw) return null;

  let text = String(raw).trim();
  if (!text || text === "-" || text === "--") return null;

  // Strip currency symbols, spaces, commas, CR/DR suffixes
  text = text
    .replace(/[₹,\s]/g, "")
    .replace(/INR/gi, "")
    .replace(/(CR|DR)$/i, "")
    .replace(/^\((.*)\)$/, "-$1")
    .replace(/^\+/, "");

  // Keep only optional leading minus, digits, and at most one decimal point
  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    return null;
  }

  const unsigned = text.startsWith("-") ? text.slice(1) : text;
  const [rupeePart, fracPart = ""] = unsigned.split(".");

  const wholeRupees = Number.parseInt(rupeePart || "0", 10);
  const paddedFrac = (fracPart + "00").slice(0, 2);
  const paise = Number.parseInt(paddedFrac, 10);

  const totalPaise = wholeRupees * 100 + paise;
  return Number.isSafeInteger(totalPaise) ? totalPaise : null;
}

function findColumn(headers: string[], candidates: RegExp[]): string | null {
  for (const regex of candidates) {
    const match = headers.find((h) => regex.test(h.trim()));
    if (match) return match;
  }
  return null;
}

function normalizeDate(raw: string): string {
  const clean = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.slice(0, 10);
  }
  const dmy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  return clean.slice(0, 10);
}

/**
 * Parses an Indian bank / UPI CSV statement into normalized integer-paise rows.
 */
export function parseCsvStatement(csvText: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: "greedy",
  });

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    warnings.push(`Skipped ${parsed.errors.length} malformed CSV line(s).`);
  }

  const headers = parsed.meta.fields ?? [];
  const dateCol = findColumn(headers, [/^date$/i, /txn.*date/i, /transaction.*date/i]);
  const descCol = findColumn(headers, [/description/i, /narration/i, /particulars/i, /payee/i, /merchant/i]);
  const debitCol = findColumn(headers, [/^debit$/i, /withdrawal/i, /dr/i, /out/i]);
  const creditCol = findColumn(headers, [/^credit$/i, /deposit/i, /cr/i, /^in$/i]);
  const amountCol = findColumn(headers, [/^amount$/i]);
  const refCol = findColumn(headers, [/ref/i, /utr/i, /txn.*id/i, /chq/i]);
  const balanceCol = findColumn(headers, [/balance/i, /closing/i]);

  if (!dateCol || !descCol) {
    throw new Error("CSV must include Date and Description (or Narration/Payee) columns.");
  }

  let openingBalancePaise: number | null = null;
  let lastBalancePaise: number | null = null;
  const rows: ParsedStatementRow[] = [];

  for (const record of parsed.data) {
    const rawDate = String(record[dateCol] ?? "").trim();
    const rawDesc = String(record[descCol] ?? "").trim();
    if (!rawDate || !rawDesc) continue;

    const rowBalance = balanceCol ? parseRupeesToPaise(record[balanceCol]) : null;
    if (rowBalance !== null) {
      lastBalancePaise = rowBalance;
    }

    // Explicit Opening Balance marker row
    if (/opening\s*balance/i.test(rawDesc)) {
      if (rowBalance !== null) {
        openingBalancePaise = rowBalance;
      }
      continue;
    }

    // Explicit Closing Balance marker row
    if (/closing\s*balance/i.test(rawDesc)) {
      if (rowBalance !== null) {
        lastBalancePaise = rowBalance;
      }
      continue;
    }

    const debitPaise = debitCol ? parseRupeesToPaise(record[debitCol]) : null;
    const creditPaise = creditCol ? parseRupeesToPaise(record[creditCol]) : null;

    let amountPaise: number | null = null;
    let direction: "IN" | "OUT" = "OUT";

    if (creditPaise !== null && creditPaise > 0) {
      amountPaise = creditPaise;
      direction = "IN";
    } else if (debitPaise !== null && debitPaise > 0) {
      amountPaise = debitPaise;
      direction = "OUT";
    } else if (amountCol && record[amountCol]) {
      const rawAmt = String(record[amountCol]).trim();
      const parsedAmt = parseRupeesToPaise(rawAmt);
      if (parsedAmt !== null && parsedAmt > 0) {
        amountPaise = parsedAmt;
        const isCredit = /\bCR\b/i.test(rawAmt) || rawAmt.startsWith("+");
        direction = isCredit ? "IN" : "OUT";
      }
    }

    if (amountPaise === null || amountPaise <= 0) {
      continue;
    }

    const refId = refCol ? String(record[refCol] ?? "").trim() || null : null;

    rows.push({
      date: normalizeDate(rawDate),
      description: rawDesc,
      amountPaise,
      direction,
      refId,
    });
  }

  // Fallback opening balance inference if no explicit "OPENING BALANCE" row exists
  if (openingBalancePaise === null) {
    if (lastBalancePaise !== null && rows.length > 0) {
      const firstRow = rows[0];
      const firstBal = balanceCol ? parseRupeesToPaise(parsed.data[0]?.[balanceCol]) : null;
      if (firstBal !== null) {
        openingBalancePaise =
          firstRow.direction === "IN"
            ? firstBal - firstRow.amountPaise
            : firstBal + firstRow.amountPaise;
      } else {
        openingBalancePaise = 0;
      }
    } else {
      openingBalancePaise = 0;
    }
  }

  const closingBalancePaise = lastBalancePaise ?? openingBalancePaise;

  return {
    rows,
    openingBalancePaise,
    closingBalancePaise,
    warnings,
  };
}
