import { NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_WORKSPACES } from "@/lib/demo-data";
import {
  getSupabaseClientIfConfigured,
  rememberPayeeLocal,
} from "@/lib/ingest/payeeMemory";
import {
  CATEGORY_TO_MATH_KEY,
  STATEMENT_CATEGORIES,
  type ApproveIngestResponse,
  type ClassifiedStatementRow,
} from "@/lib/ingest/types";
import {
  calculateSafeToSave,
  calculateSavingsRate,
  detectSpendingLeaks,
  summarizeIncomeExpense,
  type CategorySpendSnapshot,
  type WorkspaceType,
} from "@/lib/math";

export const runtime = "nodejs";

const rowSchema = z.object({
  id: z.string(),
  date: z.string(),
  description: z.string(),
  amountPaise: z.number().int().nonnegative(),
  direction: z.enum(["IN", "OUT"]),
  refId: z.string().nullable().optional(),
  normalizedPayee: z.string(),
  dedupHash: z.string(),
  type: z.enum([
    "INCOME",
    "EXPENSE",
    "OWN_TRANSFER",
    "UDHAAR_GIVEN",
    "UDHAAR_TAKEN",
    "REPAYMENT",
  ]),
  category: z.enum(STATEMENT_CATEGORIES),
  workspaceType: z.enum(["HOME", "BUSINESS"]),
  isOwnTransfer: z.boolean(),
  excludedFromTotals: z.boolean(),
  confidence: z.number(),
  classifiedBy: z.enum(["RULE", "MEMORY", "PRISM", "FALLBACK"]),
  needsUserTag: z.boolean(),
});

const approveSchema = z.object({
  proposalId: z.string().optional(),
  workspaceType: z.enum(["HOME", "BUSINESS"]).optional().default("HOME"),
  openingBalancePaise: z.number().int().optional(),
  closingBalancePaise: z.number().int().optional(),
  rows: z.array(rowSchema).min(1),
  payeeOverrides: z
    .array(
      z.object({
        normalizedPayee: z.string().min(1),
        workspaceType: z.enum(["HOME", "BUSINESS"]),
        category: z.enum(STATEMENT_CATEGORIES).optional(),
      })
    )
    .optional()
    .default([]),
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

  const parsed = approveSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid approval payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { workspaceType, payeeOverrides, closingBalancePaise } = parsed.data;

  // Apply user Personal vs Shop overrides cleanly
  const overrideMap = new Map(
    payeeOverrides.map((o) => [o.normalizedPayee, o])
  );

  const finalizedRows: ClassifiedStatementRow[] = parsed.data.rows.map((row) => {
    const ov = overrideMap.get(row.normalizedPayee);
    if (!ov) return row;
    return {
      ...row,
      workspaceType: ov.workspaceType,
      category: ov.category ?? row.category,
      needsUserTag: false,
      classifiedBy: "MEMORY",
    };
  });

  // Always remember payee overrides in local memory
  for (const ov of payeeOverrides) {
    const matchingRow = finalizedRows.find(
      (r) => r.normalizedPayee === ov.normalizedPayee
    );
    rememberPayeeLocal({
      normalizedPayee: ov.normalizedPayee,
      workspaceType: ov.workspaceType,
      category: ov.category ?? matchingRow?.category ?? "Other",
      isOwnAccount: matchingRow?.isOwnTransfer ?? false,
    });
  }

  // Try persisting to Supabase when configured; gracefully fall back to memory mode
  let savedTo: "supabase" | "memory" = "memory";
  const supabase = getSupabaseClientIfConfigured();
  if (supabase) {
    try {
      const demoUserId = "00000000-0000-4000-8000-000000000001";
      const { data: wsRows } = await supabase
        .from("workspaces")
        .select("id, type")
        .eq("user_id", demoUserId);

      const wsIdByType = new Map<WorkspaceType, string>();
      for (const w of wsRows ?? []) {
        if (w.type === "HOME" || w.type === "BUSINESS") {
          wsIdByType.set(w.type, w.id);
        }
      }

      if (wsIdByType.size > 0) {
        if (payeeOverrides.length > 0) {
          const payeePayload = payeeOverrides.map((ov) => ({
            user_id: demoUserId,
            normalized_name: ov.normalizedPayee,
            default_workspace_id: wsIdByType.get(ov.workspaceType) ?? null,
            default_category: ov.category ?? "Other",
            is_own_account: false,
          }));
          await supabase
            .from("payees")
            .upsert(payeePayload, { onConflict: "user_id,normalized_name" });
        }

        const txPayload = finalizedRows
          .filter((r) => wsIdByType.has(r.workspaceType))
          .map((r) => ({
            user_id: demoUserId,
            workspace_id: wsIdByType.get(r.workspaceType)!,
            type: r.type,
            amount_paise: r.amountPaise,
            category: CATEGORY_TO_MATH_KEY[r.category],
            payment_mode: "UPI",
            dedup_hash: r.dedupHash,
            source: "statement_upload",
            note: r.description,
            occurred_at: `${r.date}T12:00:00Z`,
            status: "APPROVED",
          }));

        if (txPayload.length > 0) {
          const { error } = await supabase
            .from("transactions")
            .upsert(txPayload, { onConflict: "user_id,dedup_hash" });
          if (!error) {
            savedTo = "supabase";
          }
        }
      }
    } catch {
      savedTo = "memory";
    }
  }

  // Recompute all financial totals deterministically from src/lib/math/
  const snapshot = DEMO_WORKSPACES[workspaceType];
  const workspaceRows = finalizedRows.filter((r) => r.workspaceType === workspaceType);

  const summary = summarizeIncomeExpense(
    workspaceRows.map((r) => ({
      date: r.date,
      amountPaise: r.amountPaise,
      payee: r.normalizedPayee,
      type: r.type,
      refId: r.refId,
    }))
  );

  // Use statement closing balance when provided for HOME (or keep demo baseline otherwise)
  const effectiveCashPaise =
    typeof closingBalancePaise === "number" && closingBalancePaise > 0 && workspaceType === "HOME"
      ? closingBalancePaise
      : snapshot.availableCashPaise;

  const safeToSave = calculateSafeToSave({
    workspaceType,
    availableCashPaise: effectiveCashPaise,
    committedOutflows14dPaise: snapshot.committedOutflows14dPaise,
    avgDailyEssentialPaise: snapshot.avgDailyEssentialPaise,
    avgDailyRestockPaise: snapshot.avgDailyRestockPaise,
  });

  // Aggregate current 30d non-essential spend by math category key and compare against prior baseline
  const priorMap = new Map(
    snapshot.categorySpend.map((s) => [s.category, s.prior30dPaise])
  );
  const importedByCategory = new Map<string, number>();

  for (const row of finalizedRows) {
    if (row.workspaceType !== "HOME") continue;
    if (row.type !== "EXPENSE" || row.isOwnTransfer) continue;
    const key = CATEGORY_TO_MATH_KEY[row.category];
    importedByCategory.set(key, (importedByCategory.get(key) ?? 0) + row.amountPaise);
  }

  const allCategoryKeys = new Set([
    ...priorMap.keys(),
    ...importedByCategory.keys(),
  ]);
  const spendSnapshots: CategorySpendSnapshot[] = Array.from(allCategoryKeys).map(
    (category) => ({
      category,
      current30dPaise: importedByCategory.get(category) ?? 0,
      prior30dPaise: priorMap.get(category) ?? 0,
    })
  );

  const leaks = detectSpendingLeaks(spendSnapshots);

  const effectiveIncomePaise =
    summary.incomePaise > 0 ? summary.incomePaise : snapshot.monthlyIncomePaise;
  const effectiveExpensePaise =
    summary.expensePaise > 0 ? summary.expensePaise : snapshot.monthlyExpensePaise;

  const savingsRate = calculateSavingsRate({
    incomePaise: effectiveIncomePaise,
    expensePaise: effectiveExpensePaise,
  });

  const allExcludedOwnTransfers = finalizedRows.filter((r) => r.isOwnTransfer).length;

  const response: ApproveIngestResponse = {
    ok: true,
    savedTo,
    importedCount: finalizedRows.length,
    rememberedPayeeCount: payeeOverrides.length,
    excludedOwnTransferCount: allExcludedOwnTransfers,
    totalIncomePaise: summary.incomePaise,
    totalExpensePaise: summary.expensePaise,
    safeToSave,
    leaks,
    savingsRate,
    rows: finalizedRows,
  };

  return NextResponse.json(response, { status: 200 });
}
