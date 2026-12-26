import { NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_WORKSPACES } from "@/lib/demo-data";
import { getSupabaseClientIfConfigured } from "@/lib/ingest/payeeMemory";
import {
  applyCommittedTransactionToSnapshot,
  getProposalById,
  updateProposalStatus,
  verifyProposalHash,
  type CommittedLedgerMutation,
  type LedgerStateInput,
  type ProposalPayload,
} from "@/lib/proposals/store";
import { computeDedupHash } from "@/lib/math";

export const runtime = "nodejs";

const originalPayloadSchema = z.object({
  workspace: z.enum(["HOME", "BUSINESS"]),
  type: z.enum(["INCOME", "EXPENSE", "UDHAAR_GIVEN", "UDHAAR_TAKEN", "REPAYMENT"]),
  amountPaise: z.number().int().positive(),
  payeeName: z.string().min(1),
  category: z.string().min(1),
  paymentMode: z.enum(["CASH", "UPI", "BANK"]),
  note: z.string().optional(),
});

const approveBodySchema = z.object({
  proposalHash: z.string().min(1),
  originalPayload: originalPayloadSchema.optional(),
  edits: z
    .object({
      amountPaise: z.number().int().positive().optional(),
      payeeName: z.string().trim().min(1).max(120).optional(),
      workspace: z.enum(["HOME", "BUSINESS"]).optional(),
      category: z.string().trim().min(1).max(60).optional(),
      type: z
        .enum(["INCOME", "EXPENSE", "UDHAAR_GIVEN", "UDHAAR_TAKEN", "REPAYMENT"])
        .optional(),
      paymentMode: z.enum(["CASH", "UPI", "BANK"]).optional(),
      note: z.string().max(240).optional(),
    })
    .optional(),
  currentLedgerState: z
    .object({
      workspace: z.enum(["HOME", "BUSINESS"]),
      workspaceName: z.string(),
      availableCashPaise: z.number().int(),
      pendingUdhaarPaise: z.number().int(),
      committedOutflows14dPaise: z.number().int(),
      avgDailyEssentialPaise: z.number().int().optional(),
      avgDailyRestockPaise: z.number().int().optional(),
      monthlyIncomePaise: z.number().int(),
      monthlyExpensePaise: z.number().int(),
      categorySpend: z.array(
        z.object({
          category: z.string(),
          current30dPaise: z.number().int(),
          prior30dPaise: z.number().int(),
          isEssential: z.boolean().optional(),
        })
      ),
    })
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = approveBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid approval payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Locate stored proposal (Supabase or process-local store), falling back to signed originalPayload on serverless cold starts
  const stored = await getProposalById(id);
  const basePayload: ProposalPayload | null = stored
    ? {
        workspace: stored.workspace,
        type: stored.type,
        amountPaise: stored.amountPaise,
        payeeName: stored.payeeName,
        category: stored.category,
        paymentMode: stored.paymentMode,
        note: stored.note,
      }
    : parsed.data.originalPayload ?? null;

  if (!basePayload) {
    return NextResponse.json(
      { ok: false, error: "Proposal not found or expired." },
      { status: 404 }
    );
  }

  // Strict SHA-256 tamper verification
  const expectedHash = stored ? stored.proposalHash : parsed.data.proposalHash;
  const hashMatches =
    expectedHash === parsed.data.proposalHash &&
    verifyProposalHash(basePayload, parsed.data.proposalHash);

  if (!hashMatches) {
    return NextResponse.json(
      {
        ok: false,
        error: "Proposal hash verification failed. Entry was not saved.",
      },
      { status: 400 }
    );
  }

  if (stored && stored.status === "REJECTED") {
    return NextResponse.json(
      { ok: false, error: "This proposal was already cancelled." },
      { status: 409 }
    );
  }

  // Apply explicit user edits (from inline Edit mode) cleanly on top of the verified proposal
  const edits = parsed.data.edits;
  const committed: CommittedLedgerMutation = {
    id: `tx-${id.slice(0, 8)}-${Date.now()}`,
    workspace: edits?.workspace ?? basePayload.workspace,
    type: edits?.type ?? basePayload.type,
    amountPaise: edits?.amountPaise ?? basePayload.amountPaise,
    payeeName: edits?.payeeName ?? basePayload.payeeName,
    category: edits?.category ?? basePayload.category,
    paymentMode: edits?.paymentMode ?? basePayload.paymentMode,
    note: edits?.note ?? basePayload.note,
    occurredAt: new Date().toISOString(),
  };

  // Mark proposal APPROVED and try persisting to Supabase `transactions`
  await updateProposalStatus(id, "APPROVED");

  let savedTo: "supabase" | "memory" = "memory";
  const supabase = getSupabaseClientIfConfigured();
  if (supabase) {
    try {
      const demoUserId = "00000000-0000-4000-8000-000000000001";
      const { data: wsRow } = await supabase
        .from("workspaces")
        .select("id")
        .eq("user_id", demoUserId)
        .eq("type", committed.workspace)
        .limit(1)
        .maybeSingle();

      if (wsRow?.id) {
        const dedupHash = computeDedupHash({
          date: committed.occurredAt,
          amountPaise: committed.amountPaise,
          normalizedPayee: committed.payeeName,
          refId: id,
        });

        const { error } = await supabase.from("transactions").insert({
          user_id: demoUserId,
          workspace_id: wsRow.id,
          type: committed.type,
          amount_paise: committed.amountPaise,
          category: committed.category.toLowerCase().replace(/\s+/g, "_"),
          payment_mode: committed.paymentMode,
          dedup_hash: dedupHash,
          source: "voice_proposal",
          note: `${committed.payeeName}${committed.note ? ` — ${committed.note}` : ""}`,
          occurred_at: committed.occurredAt,
          status: "APPROVED",
        });

        if (!error) {
          savedTo = "supabase";
        }
      }
    } catch {
      savedTo = "memory";
    }
  }

  // Recompute deterministic totals from src/lib/math/
  const demo = DEMO_WORKSPACES[committed.workspace];
  const baseState: LedgerStateInput = parsed.data.currentLedgerState ?? {
    workspace: demo.type,
    workspaceName: demo.name,
    availableCashPaise: demo.availableCashPaise,
    pendingUdhaarPaise: demo.pendingUdhaarPaise,
    committedOutflows14dPaise: demo.committedOutflows14dPaise,
    avgDailyEssentialPaise: demo.avgDailyEssentialPaise,
    avgDailyRestockPaise: demo.avgDailyRestockPaise,
    monthlyIncomePaise: demo.monthlyIncomePaise,
    monthlyExpensePaise: demo.monthlyExpensePaise,
    categorySpend: demo.categorySpend,
  };

  const recomputed = applyCommittedTransactionToSnapshot(baseState, {
    workspace: committed.workspace,
    type: committed.type,
    amountPaise: committed.amountPaise,
    category: committed.category,
  });

  return NextResponse.json(
    {
      ok: true,
      savedTo,
      proposalId: id,
      status: "APPROVED",
      committedTransaction: committed,
      ...recomputed,
    },
    { status: 200 }
  );
}
