/**
 * Deterministic spending leak detector (Home non-essential categories).
 * Pure TypeScript — ZERO floating-point money math, ZERO AI imports.
 *
 * Rules:
 *   - Flag non-essential Home categories where:
 *       * prior30dPaise > 0  AND current30dPaise >= prior30dPaise * 1.25  (checked in integers: current * 100 >= prior * 125)
 *       * prior30dPaise === 0 AND current30dPaise >= 100000 (₹1,000)
 *   - Computes annualizedSavingsIfHalvedPaise = Math.trunc(current30dPaise / 2) * 12
 */

import { assertIntegerPaise } from "./format";

export const LEAK_NO_BASELINE_THRESHOLD_PAISE = 100000; // ₹1,000
export const ESSENTIAL_CATEGORIES = new Set([
  "rent",
  "groceries",
  "utilities",
  "electricity",
  "medical",
  "education",
  "school_fees",
  "insurance",
  "emi",
  "loan_repayment",
  "restock",
  "transfer",
  "udhaar",
  "salary_draw",
]);

export interface CategorySpendSnapshot {
  category: string;
  current30dPaise: number;
  prior30dPaise: number;
  isEssential?: boolean;
}

export interface SpendingLeak {
  category: string;
  current30dPaise: number;
  prior30dPaise: number;
  deltaPaise: number;
  /** Integer whole percent increase (null when there is no prior baseline). */
  percentIncrease: number | null;
  annualizedSavingsIfHalvedPaise: number;
}

/**
 * Detects non-essential spending leaks and calculates 1-year savings if halved.
 * Results are sorted by highest annualized savings impact first.
 */
export function detectSpendingLeaks(
  snapshots: readonly CategorySpendSnapshot[]
): SpendingLeak[] {
  const leaks: SpendingLeak[] = [];

  for (const snap of snapshots) {
    const current = assertIntegerPaise(snap.current30dPaise, `current30dPaise(${snap.category})`);
    const prior = assertIntegerPaise(snap.prior30dPaise, `prior30dPaise(${snap.category})`);

    if (current < 0 || prior < 0) {
      throw new RangeError(`Spend values cannot be negative for category ${snap.category}`);
    }

    const normalizedCategory = snap.category.trim().toLowerCase();
    const isEssential = snap.isEssential ?? ESSENTIAL_CATEGORIES.has(normalizedCategory);
    if (isEssential) {
      continue;
    }

    const isLeak =
      prior === 0
        ? current >= LEAK_NO_BASELINE_THRESHOLD_PAISE
        : current * 100 >= prior * 125;

    if (!isLeak) {
      continue;
    }

    const deltaPaise = current - prior;
    const percentIncrease = prior > 0 ? Math.round((deltaPaise * 100) / prior) : null;
    const annualizedSavingsIfHalvedPaise = Math.trunc(current / 2) * 12;

    leaks.push({
      category: normalizedCategory,
      current30dPaise: current,
      prior30dPaise: prior,
      deltaPaise,
      percentIncrease,
      annualizedSavingsIfHalvedPaise,
    });
  }

  return leaks.sort(
    (a, b) => b.annualizedSavingsIfHalvedPaise - a.annualizedSavingsIfHalvedPaise
  );
}
