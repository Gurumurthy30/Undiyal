/**
 * Deterministic statement reconciler, deduplicator, and own-transfer guard.
 * Pure TypeScript — ZERO floating-point money math, ZERO AI imports.
 */

import { assertIntegerPaise } from "./format";

export type TransactionType =
  | "INCOME"
  | "EXPENSE"
  | "OWN_TRANSFER"
  | "UDHAAR_GIVEN"
  | "UDHAAR_TAKEN"
  | "REPAYMENT";

export interface ReconcileTransactionInput {
  date: string;
  amountPaise: number;
  payee: string;
  type: TransactionType;
  refId?: string | null;
}

export interface TaggedTransaction<T extends ReconcileTransactionInput> {
  transaction: T;
  dedupHash: string;
  isOwnTransfer: boolean;
  excludedFromTotals: boolean;
}

export interface ReconciliationResult {
  matched: boolean;
  diffPaise: number;
}

/**
 * Normalizes a payee name for deterministic hashing and matching.
 */
export function normalizePayee(payee: string): string {
  return payee
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Produces a deterministic hash string from date + amountPaise + normalizedPayee + refId.
 * Pure synchronous FNV-1a 64-bit-style hex pair so it runs identically in Node, Edge, and browsers.
 */
export function computeDedupHash(input: {
  date: string;
  amountPaise: number;
  normalizedPayee: string;
  refId?: string | null;
}): string {
  assertIntegerPaise(input.amountPaise, "amountPaise");

  const canonical = [
    input.date.trim().slice(0, 10),
    String(input.amountPaise),
    normalizePayee(input.normalizedPayee),
    (input.refId ?? "").trim().toLowerCase(),
  ].join("|");

  let h1 = 0xdeadbeef ^ canonical.length;
  let h2 = 0x41c6ce57 ^ canonical.length;

  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `${hex1}${hex2}`;
}

/**
 * Verifies openingBalancePaise + totalInPaise - totalOutPaise === closingBalancePaise.
 * `diffPaise` is `computedClosingPaise - closingBalancePaise` (0 when matched).
 */
export function verifyReconciliation(input: {
  openingBalancePaise: number;
  totalInPaise: number;
  totalOutPaise: number;
  closingBalancePaise: number;
}): ReconciliationResult {
  const opening = assertIntegerPaise(input.openingBalancePaise, "openingBalancePaise");
  const totalIn = assertIntegerPaise(input.totalInPaise, "totalInPaise");
  const totalOut = assertIntegerPaise(input.totalOutPaise, "totalOutPaise");
  const closing = assertIntegerPaise(input.closingBalancePaise, "closingBalancePaise");

  const expectedClosing = opening + totalIn - totalOut;
  const diffPaise = expectedClosing - closing;

  return {
    matched: diffPaise === 0,
    diffPaise,
  };
}

/**
 * Deduplicates transactions by deterministic hash (`date + amountPaise + normalizedPayee + refId`).
 * Preserves first occurrence order.
 */
export function deduplicateTransactions<T extends ReconcileTransactionInput>(
  transactions: readonly T[]
): {
  unique: T[];
  duplicates: T[];
  hashes: string[];
} {
  const seen = new Set<string>();
  const unique: T[] = [];
  const duplicates: T[] = [];
  const hashes: string[] = [];

  for (const tx of transactions) {
    const hash = computeDedupHash({
      date: tx.date,
      amountPaise: tx.amountPaise,
      normalizedPayee: tx.payee,
      refId: tx.refId,
    });

    if (seen.has(hash)) {
      duplicates.push(tx);
    } else {
      seen.add(hash);
      unique.push(tx);
      hashes.push(hash);
    }
  }

  return { unique, duplicates, hashes };
}

/**
 * Flags OWN_TRANSFER transactions so they are excluded from spending and income totals.
 */
export function tagTransactionsForTotals<T extends ReconcileTransactionInput>(
  transactions: readonly T[]
): TaggedTransaction<T>[] {
  return transactions.map((tx) => {
    const isOwnTransfer = tx.type === "OWN_TRANSFER";
    return {
      transaction: tx,
      dedupHash: computeDedupHash({
        date: tx.date,
        amountPaise: tx.amountPaise,
        normalizedPayee: tx.payee,
        refId: tx.refId,
      }),
      isOwnTransfer,
      excludedFromTotals: isOwnTransfer,
    };
  });
}

/**
 * Summarizes income and expense strictly in integer paise, excluding OWN_TRANSFER rows
 * (and udhaar entries, which are receivables/payables rather than P&L income/expense).
 */
export function summarizeIncomeExpense(
  transactions: readonly ReconcileTransactionInput[]
): {
  incomePaise: number;
  expensePaise: number;
  ownTransferExcludedPaise: number;
  ownTransferCount: number;
} {
  let incomePaise = 0;
  let expensePaise = 0;
  let ownTransferExcludedPaise = 0;
  let ownTransferCount = 0;

  for (const tx of transactions) {
    assertIntegerPaise(tx.amountPaise, "amountPaise");

    if (tx.type === "OWN_TRANSFER") {
      ownTransferExcludedPaise += tx.amountPaise;
      ownTransferCount += 1;
    } else if (tx.type === "INCOME") {
      incomePaise += tx.amountPaise;
    } else if (tx.type === "EXPENSE") {
      expensePaise += tx.amountPaise;
    }
  }

  return {
    incomePaise,
    expensePaise,
    ownTransferExcludedPaise,
    ownTransferCount,
  };
}
