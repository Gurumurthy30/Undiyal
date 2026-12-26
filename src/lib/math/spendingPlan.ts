/**
 * Deterministic Needs / Wants / Can Skip spending plan analyzer.
 * Strictly integer-paise math — ZERO AI imports.
 */

import { assertIntegerPaise } from "./format";

export type SpendingBucket = "NEED" | "WANT" | "SKIP";

export interface SpendingEntryInput {
  category: string;
  amountPaise: number;
  type: "INCOME" | "EXPENSE" | "OWN_TRANSFER" | "UDHAAR_GIVEN" | "UDHAAR_TAKEN" | "REPAYMENT";
}

export interface CategoryBreakdownItem {
  category: string;
  amountPaise: number;
  sharePercent: number; // integer 0..100
  bucket: SpendingBucket;
}

export interface SpendingPlanSummary {
  totalSpentPaise: number;
  needsPaise: number;
  wantsPaise: number;
  skipsPaise: number;
  needsPercent: number;
  wantsPercent: number;
  skipsPercent: number;
  /** Skipping all `SKIP` leaks + trimming `WANT` by 20% (integer paise). */
  potentialMonthlySavingsPaise: number;
  potentialAnnualSavingsPaise: number;
  topCategories: CategoryBreakdownItem[];
}

const NEED_CATEGORIES = new Set([
  "rent",
  "electricity",
  "utilities",
  "groceries",
  "school_fees",
  "education",
  "medical",
  "insurance",
  "emi",
  "loan_repayment",
  "restock",
  "shop_inventory",
]);

const SKIP_CATEGORIES = new Set([
  "food_delivery",
  "impulse",
  "impulse_upi",
  "subscriptions",
  "unused_subscription",
  "gaming_apps",
  "tea_snacks",
  "snacks",
]);

/**
 * Deterministically maps a category string into Must Spend (NEED),
 * Can Reduce (WANT), or Can Skip (SKIP).
 */
export function classifySpendingBucket(category: string): SpendingBucket {
  const norm = category.trim().toLowerCase().replace(/\s+/g, "_");
  if (NEED_CATEGORIES.has(norm)) return "NEED";
  if (SKIP_CATEGORIES.has(norm)) return "SKIP";
  return "WANT";
}

/**
 * Computes exact bucket totals, percentages, top 5 ranked categories,
 * and concrete savings potential: Skip 100% + trim Wants by 20%.
 */
export function analyzeSpendingPlan(
  entries: readonly SpendingEntryInput[],
  topLimit = 5
): SpendingPlanSummary {
  let needsPaise = 0;
  let wantsPaise = 0;
  let skipsPaise = 0;
  const byCategory = new Map<string, number>();

  for (const entry of entries) {
    if (entry.type !== "EXPENSE") continue;
    const amt = assertIntegerPaise(entry.amountPaise, `amountPaise(${entry.category})`);
    if (amt <= 0) continue;

    const norm = entry.category.trim().toLowerCase().replace(/\s+/g, "_") || "other";
    const bucket = classifySpendingBucket(norm);

    if (bucket === "NEED") needsPaise += amt;
    else if (bucket === "SKIP") skipsPaise += amt;
    else wantsPaise += amt;

    byCategory.set(norm, (byCategory.get(norm) ?? 0) + amt);
  }

  const totalSpentPaise = needsPaise + wantsPaise + skipsPaise;

  const pct = (part: number): number =>
    totalSpentPaise > 0 ? Math.round((part * 100) / totalSpentPaise) : 0;

  const needsPercent = pct(needsPaise);
  const skipsPercent = pct(skipsPaise);
  const wantsPercent =
    totalSpentPaise > 0
      ? Math.max(0, 100 - needsPercent - skipsPercent)
      : 0;

  // Concrete companion callout: Skip leaks + trim Wants by 20%
  const trimmedWantsPaise = Math.round((wantsPaise * 20) / 100);
  const potentialMonthlySavingsPaise = skipsPaise + trimmedWantsPaise;
  const potentialAnnualSavingsPaise = potentialMonthlySavingsPaise * 12;

  const topCategories: CategoryBreakdownItem[] = Array.from(byCategory.entries())
    .map(([category, amountPaise]) => ({
      category,
      amountPaise,
      sharePercent: pct(amountPaise),
      bucket: classifySpendingBucket(category),
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise)
    .slice(0, Math.max(1, topLimit));

  return {
    totalSpentPaise,
    needsPaise,
    wantsPaise,
    skipsPaise,
    needsPercent,
    wantsPercent,
    skipsPercent,
    potentialMonthlySavingsPaise,
    potentialAnnualSavingsPaise,
    topCategories,
  };
}
