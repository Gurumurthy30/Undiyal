/**
 * Deterministic proposal staging, SHA-256 signing/verification,
 * and integer-paise commit math helpers for the PROPOSE -> APPROVE -> COMMIT gate.
 */

import crypto from "node:crypto";
import { getSupabaseClientIfConfigured } from "@/lib/ingest/payeeMemory";
import {
  assertIntegerPaise,
  calculateSafeToSave,
  calculateSavingsRate,
  detectSpendingLeaks,
  normalizePayee,
  type CategorySpendSnapshot,
  type SafeToSaveResult,
  type SavingsRateResult,
  type SpendingLeak,
  type TransactionType,
  type WorkspaceType,
} from "@/lib/math";

export type ProposalPaymentMode = "CASH" | "UPI" | "BANK";
export type ProposalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ProposableTransactionType = Exclude<TransactionType, "OWN_TRANSFER">;

export interface ProposalPayload {
  workspace: WorkspaceType;
  type: ProposableTransactionType;
  amountPaise: number;
  payeeName: string;
  category: string;
  paymentMode: ProposalPaymentMode;
  note?: string;
}

export interface TransactionProposal extends ProposalPayload {
  id: string;
  proposalHash: string;
  status: ProposalStatus;
  createdAt: string;
  expiresAt: string;
}

export interface LedgerStateInput {
  workspace: WorkspaceType;
  workspaceName: string;
  availableCashPaise: number;
  pendingUdhaarPaise: number;
  committedOutflows14dPaise: number;
  avgDailyEssentialPaise?: number;
  avgDailyRestockPaise?: number;
  monthlyIncomePaise: number;
  monthlyExpensePaise: number;
  categorySpend: CategorySpendSnapshot[];
  overdueUdhaar?: {
    payeeName: string;
    amountPaise: number;
    daysOverdue: number;
  } | null;
}

export interface CommittedLedgerMutation {
  id: string;
  workspace: WorkspaceType;
  type: ProposableTransactionType;
  amountPaise: number;
  payeeName: string;
  category: string;
  paymentMode: ProposalPaymentMode;
  note?: string;
  occurredAt: string;
}

export interface RecomputedLedgerSnapshot {
  availableCashPaise: number;
  pendingUdhaarPaise: number;
  monthlyIncomePaise: number;
  monthlyExpensePaise: number;
  categorySpend: CategorySpendSnapshot[];
  safeToSave: SafeToSaveResult;
  savingsRate: SavingsRateResult;
  leaks: SpendingLeak[];
}

// Process-local fallback store (used alongside Supabase when configured)
const localProposalStore = new Map<string, TransactionProposal>();

/**
 * Computes a deterministic SHA-256 hex digest over the canonical proposal fields.
 */
export function computeProposalHash(payload: ProposalPayload): string {
  assertIntegerPaise(payload.amountPaise, "amountPaise");

  const canonical = JSON.stringify({
    amountPaise: payload.amountPaise,
    category: payload.category.trim().toLowerCase(),
    note: (payload.note ?? "").trim(),
    payeeName: normalizePayee(payload.payeeName),
    paymentMode: payload.paymentMode,
    type: payload.type,
    workspace: payload.workspace,
  });

  return crypto.createHash("sha256").update(canonical).digest("hex");
}

/**
 * Constant-time verification of a proposal payload against its expected SHA-256 hash.
 */
export function verifyProposalHash(
  payload: ProposalPayload,
  expectedHash: string
): boolean {
  if (!expectedHash || typeof expectedHash !== "string") {
    return false;
  }
  const actualHex = computeProposalHash(payload);
  try {
    const a = Buffer.from(actualHex, "hex");
    const b = Buffer.from(expectedHash.trim(), "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Creates a PENDING signed transaction proposal.
 * NEVER writes to `transactions` — only stages in `proposals`.
 */
export async function createPendingProposal(
  payload: ProposalPayload
): Promise<TransactionProposal> {
  assertIntegerPaise(payload.amountPaise, "amountPaise");
  if (payload.amountPaise <= 0) {
    throw new RangeError("Proposal amountPaise must be greater than zero.");
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const proposalHash = computeProposalHash(payload);

  const proposal: TransactionProposal = {
    id,
    ...payload,
    proposalHash,
    status: "PENDING",
    createdAt,
    expiresAt,
  };

  localProposalStore.set(id, proposal);

  const supabase = getSupabaseClientIfConfigured();
  if (supabase) {
    try {
      const demoUserId = "00000000-0000-4000-8000-000000000001";
      await supabase.from("proposals").upsert(
        {
          id,
          user_id: demoUserId,
          tool_name: "propose_transaction",
          payload_json: payload,
          proposal_hash: proposalHash,
          status: "PENDING",
          expires_at: expiresAt,
        },
        { onConflict: "id" }
      );
    } catch {
      // Graceful fallback to local proposal store when DB is not yet seeded/connected
    }
  }

  return proposal;
}

export async function getProposalById(
  id: string
): Promise<TransactionProposal | null> {
  const local = localProposalStore.get(id);
  if (local) return local;

  const supabase = getSupabaseClientIfConfigured();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from("proposals")
      .select("id, payload_json, proposal_hash, status, expires_at, created_at")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    const payload = data.payload_json as ProposalPayload;
    return {
      id: data.id,
      ...payload,
      proposalHash: data.proposal_hash,
      status: data.status as ProposalStatus,
      createdAt: data.created_at,
      expiresAt: data.expires_at,
    };
  } catch {
    return null;
  }
}

export async function updateProposalStatus(
  id: string,
  status: ProposalStatus
): Promise<void> {
  const existing = localProposalStore.get(id);
  if (existing) {
    localProposalStore.set(id, { ...existing, status });
  }

  const supabase = getSupabaseClientIfConfigured();
  if (supabase) {
    try {
      await supabase.from("proposals").update({ status }).eq("id", id);
    } catch {
      // Non-fatal in demo/offline mode
    }
  }
}

export function clearLocalProposals(): void {
  localProposalStore.clear();
}

/**
 * Pure deterministic integer-paise updater applying a committed transaction
 * to a workspace snapshot and recomputing Safe-to-Save, Savings Rate, and Leaks.
 */
export function applyCommittedTransactionToSnapshot(
  state: LedgerStateInput,
  tx: {
    workspace: WorkspaceType;
    type: ProposableTransactionType;
    amountPaise: number;
    category: string;
  }
): RecomputedLedgerSnapshot {
  const amount = assertIntegerPaise(tx.amountPaise, "amountPaise");

  let availableCashPaise = assertIntegerPaise(
    state.availableCashPaise,
    "availableCashPaise"
  );
  let pendingUdhaarPaise = assertIntegerPaise(
    state.pendingUdhaarPaise,
    "pendingUdhaarPaise"
  );
  let monthlyIncomePaise = assertIntegerPaise(
    state.monthlyIncomePaise,
    "monthlyIncomePaise"
  );
  let monthlyExpensePaise = assertIntegerPaise(
    state.monthlyExpensePaise,
    "monthlyExpensePaise"
  );

  const nextCategorySpend = state.categorySpend.map((s) => ({ ...s }));

  // Apply cash & P&L impact ONLY if transaction belongs to this workspace
  if (tx.workspace === state.workspace) {
    if (tx.type === "INCOME") {
      availableCashPaise += amount;
      monthlyIncomePaise += amount;
    } else if (tx.type === "EXPENSE") {
      availableCashPaise = Math.max(0, availableCashPaise - amount);
      monthlyExpensePaise += amount;

      const normCat = tx.category.trim().toLowerCase().replace(/\s+/g, "_");
      const existing = nextCategorySpend.find((c) => c.category === normCat);
      if (existing) {
        existing.current30dPaise += amount;
      } else {
        nextCategorySpend.push({
          category: normCat,
          current30dPaise: amount,
          prior30dPaise: 0,
        });
      }
    } else if (tx.type === "UDHAAR_GIVEN") {
      // Cash goes out; uncollected udhaar is tracked separately (NEVER counted in availableCashPaise!)
      availableCashPaise = Math.max(0, availableCashPaise - amount);
      pendingUdhaarPaise += amount;
    } else if (tx.type === "UDHAAR_TAKEN") {
      availableCashPaise += amount;
    } else if (tx.type === "REPAYMENT") {
      availableCashPaise += amount;
      pendingUdhaarPaise = Math.max(0, pendingUdhaarPaise - amount);
    }
  }

  const safeToSave = calculateSafeToSave({
    workspaceType: state.workspace,
    availableCashPaise,
    committedOutflows14dPaise: state.committedOutflows14dPaise,
    avgDailyEssentialPaise: state.avgDailyEssentialPaise,
    avgDailyRestockPaise: state.avgDailyRestockPaise,
  });

  const savingsRate = calculateSavingsRate({
    incomePaise: monthlyIncomePaise,
    expensePaise: monthlyExpensePaise,
  });

  const leaks = detectSpendingLeaks(nextCategorySpend);

  return {
    availableCashPaise,
    pendingUdhaarPaise,
    monthlyIncomePaise,
    monthlyExpensePaise,
    categorySpend: nextCategorySpend,
    safeToSave,
    savingsRate,
    leaks,
  };
}
